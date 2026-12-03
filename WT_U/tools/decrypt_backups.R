## WT_U — decrypt participants' backup files and convert them to the Meta / Days layout of the study sheet.
##
## When the final save cannot be confirmed, the results screen lets the participant download (or copy) an ENCRYPTED
## backup of their responses (index.html, encryptBackup_(): the same key and envelope as WT_F). This script:
##   1. finds every backup in IN_DIR: downloaded files (*.json) or copied text saved as .txt;
##   2. decrypts them with the private key (RSA-OAEP + AES-256-GCM) and saves the plain JSON next to each file
##      (<name>.decrypted.json);
##   3. writes one Excel file with sheets Meta and Days, with exactly the columns, in the same order, as the study sheet
##      (read from ../backend.txt), filled as the backend fills them, plus a Backups sheet with checks.
##
## Usage (from R or a terminal):
##   Rscript decrypt_backups.R [IN_DIR] [OUT_XLSX]
## Defaults: IN_DIR = Downloads; OUT_XLSX = IN_DIR/WT_U_backups_<timestamp>.xlsx.
## The private key path can be overridden with the WT_BACKUP_KEY env var.
## The private key must NEVER be put in the study folder or published: it stays in DATA/WastedTime/keys.

suppressMessages({ library(openssl); library(jsonlite); library(openxlsx) })

KEY_FILE <- Sys.getenv("WT_BACKUP_KEY",
  "C:/Users/mkliv/Desktop/Research/DATA/WastedTime/keys/WT_F_backup_private.pem")

args   <- commandArgs(trailingOnly = TRUE)
IN_DIR <- if (length(args) >= 1) args[1] else "C:/Users/mkliv/Downloads"
OUT    <- if (length(args) >= 2) args[2] else
  file.path(IN_DIR, paste0("WT_U_backups_", format(Sys.time(), "%Y%m%d_%H%M"), ".xlsx"))

# backend.txt sits one folder up from this script
script_dir <- local({
  f <- sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE))
  if (length(f)) dirname(normalizePath(f)) else
    "C:/Users/mkliv/Desktop/Research/Projects/WastedTime2026/experiment/WT_U/tools"
})
BACKEND <- file.path(script_dir, "..", "backend.txt")

## ── Column order, straight from the backend ──────────────────────────
read_header <- function(name) {
  be <- readLines(BACKEND, encoding = "UTF-8", warn = FALSE)
  s  <- grep(paste0("^var ", name, " = \\["), be)
  e  <- s + which(grepl("^\\];", be[(s + 1):length(be)]))[1]
  body <- gsub("//.*$", "", be[s:e])
  gsub("'", "", unlist(regmatches(body, gregexpr("'[^']+'", body))))
}
META_COLS  <- read_header("META_HEADER")
DAY_COLS   <- read_header("DAY_HEADER")
INPUT_COLS <- c("inputs", "inputs_2", "inputs_3")
CELL_MAX   <- 30000   # as the backend's splitCell_

## ── Decryption ───────────────────────────────────────────────────────
key <- read_key(KEY_FILE)

decrypt_envelope <- function(env) {
  aes <- rsa_decrypt(base64_decode(env$enc_key), key, oaep = TRUE)
  ct  <- base64_decode(env$data)
  ct  <- ct[seq_len(length(ct) - 16)]  # drop the 16-byte GCM tag (R's openssl does GCM without it)
  pt  <- aes_gcm_decrypt(ct, key = aes, iv = base64_decode(env$iv))
  p   <- rawToChar(pt); Encoding(p) <- "UTF-8"
  fromJSON(p, simplifyVector = FALSE)
}

## ── Helpers ──────────────────────────────────────────────────────────
cell <- function(v) {
  if (is.null(v)) return(NA)
  if (is.list(v)) return(as.character(toJSON(v, auto_unbox = TRUE, null = "null")))  # objects/arrays → JSON text, as on the sheet
  if (length(v) == 0) return(NA)
  if (length(v) > 1) return(as.character(toJSON(v)))
  v
}
num <- function(v) suppressWarnings(as.numeric(v))
ID_COLS <- c("prolific_pid", "study_id", "session_id")
split_cell <- function(s, n) vapply(seq_len(n), function(k) substr(s, (k - 1) * CELL_MAX + 1, k * CELL_MAX), "")

rows_to_df <- function(rows, cols) {
  if (!length(rows)) return(setNames(data.frame(matrix(nrow = 0, ncol = length(cols))), cols))
  df <- as.data.frame(lapply(setNames(cols, cols), function(cn)
    vapply(rows, function(r) { v <- r[[cn]]; if (is.null(v) || (length(v) == 1 && is.na(v))) NA_character_ else as.character(v) }, "")),
    stringsAsFactors = FALSE, check.names = FALSE)
  for (cn in setdiff(cols, c(ID_COLS, INPUT_COLS))) df[[cn]] <- type.convert(df[[cn]], as.is = TRUE)
  df
}

## ── Find and read the backups ────────────────────────────────────────
files <- list.files(IN_DIR, pattern = "\\.(json|txt)$", full.names = TRUE)
files <- files[!grepl("\\.decrypted\\.json$", files)]

meta_rows <- list(); day_rows <- list(); log_rows <- list()

for (f in files) {
  txt <- paste(readLines(f, encoding = "UTF-8", warn = FALSE), collapse = "\n")
  obj <- tryCatch(fromJSON(txt, simplifyVector = FALSE), error = function(e) NULL)
  if (is.null(obj) || !identical(obj$format, "WT_L-encrypted-backup-v1")) next
  p <- tryCatch(decrypt_envelope(obj), error = function(e) { message("Cannot decrypt ", basename(f), ": ", conditionMessage(e)); NULL })
  if (is.null(p)) next
  if (is.null(p$days)) { message(basename(f), ": not a WT_U backup (no days), skipped"); next }
  writeLines(toJSON(p, auto_unbox = TRUE, pretty = TRUE, null = "null"), sub("\\.(json|txt)$", ".decrypted.json", f), useBytes = TRUE)

  sl  <- p$study_level
  pid <- as.character(cell(p$prolific_pid)); sid <- cell(p$study_id); ses <- cell(p$session_id)

  ## Meta row: same mapping as the backend's upsertMeta_
  m <- setNames(vector("list", length(META_COLS)), META_COLS)
  for (cn in META_COLS) m[[cn]] <- cell(sl[[cn]])
  m$prolific_pid <- pid; m$study_id <- sid; m$session_id <- ses
  m$last_updated_iso <- cell(p$created_at)
  if ("reload_log_json" %in% META_COLS) m$reload_log_json <- as.character(toJSON(if (is.null(sl$reload_log)) list() else sl$reload_log, auto_unbox = TRUE))
  m$study_complete_at <- NA   # never confirmed by the server
  meta_rows[[length(meta_rows) + 1]] <- m

  ## Days rows: one per day played (attempt), as the backend's upsertDayRows_
  days <- p$days
  dayn <- vapply(days, function(d) num(cell(d$day)), 0)
  att  <- vapply(days, function(d) { a <- num(cell(d$attempt)); if (is.na(a)) 1 else a }, 0)
  for (k in seq_along(days)) {
    d <- days[[k]]
    r <- setNames(vector("list", length(DAY_COLS)), DAY_COLS)
    for (cn in setdiff(DAY_COLS, INPUT_COLS)) r[[cn]] <- cell(d[[cn]])
    parts <- split_cell(if (is.null(d$inputs)) "" else as.character(d$inputs), length(INPUT_COLS))
    for (j in seq_along(INPUT_COLS)) r[[INPUT_COLS[j]]] <- parts[j]
    r$prolific_pid <- pid; r$study_id <- sid; r$session_id <- ses
    r$demo_mode <- cell(sl$demo_mode); r$attempt <- att[k]
    r$is_latest_attempt <- as.integer(att[k] == max(att[dayn == dayn[k]]))
    r$last_updated_iso <- cell(p$created_at)
    day_rows[[length(day_rows) + 1]] <- r
  }

  ## Checks: the five days present, and the pay of the days reached adding up to the reward pool
  latest <- days[vapply(seq_along(days), function(k) dayn[k] > 0 && att[k] == max(att[dayn == dayn[k]]), TRUE)]
  pays   <- vapply(latest, function(d) num(cell(d$pay)), 0)
  issues <- c(
    if (length(latest) < 5) paste0("only ", length(latest), " of 5 days"),
    if (length(latest) == 5 && !is.na(num(sl$reward_pool)) && abs(sum(pays) - num(sl$reward_pool)) > 1e-6) "pays do not sum to reward_pool",
    if (any(vapply(latest, function(d) !identical(cell(d$outcome), "arrived"), TRUE))) "a day not arrived"
  )
  log_rows[[length(log_rows) + 1]] <- list(
    file = basename(f), prolific_pid = pid, study_id = sid, error_code = cell(p$error_code), created_at = cell(p$created_at),
    n_rows = length(days), days_played = length(latest), reward_pool = cell(sl$reward_pool),
    checks = if (length(issues)) paste(issues, collapse = "; ") else "OK")
  cat(sprintf("%-50s pid=%s rows=%d  %s\n", basename(f), pid, length(days), if (length(issues)) paste("CHECK:", paste(issues, collapse = "; ")) else "OK"))
}

if (!length(meta_rows)) stop("No WT_U backup files found in ", IN_DIR)

wb <- createWorkbook()
addWorksheet(wb, "Meta");    writeData(wb, "Meta", rows_to_df(meta_rows, META_COLS))
addWorksheet(wb, "Days");    writeData(wb, "Days", rows_to_df(day_rows, DAY_COLS))
addWorksheet(wb, "Backups"); writeData(wb, "Backups", rows_to_df(log_rows, names(log_rows[[1]])))
saveWorkbook(wb, OUT, overwrite = TRUE)
cat("\nWritten:", OUT, "\n")
