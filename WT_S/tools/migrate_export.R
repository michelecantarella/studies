# WT_S: brings an export from an earlier backend to the current headers (backend.txt), filling the new columns that can
# be rebuilt from what was recorded. Usage:
#   Rscript WT_S/tools/migrate_export.R <export.xlsx> <backend.txt> <out.xlsx>
# Rebuilt:
#   Meta exit_reason     'no_data' if every round was given up or ended by the penalties; blank otherwise (the time limits
#                        and the comprehension-check exit did not exist yet); exit_at blank.
#   alt_type             from alt_good: 'low' (1) / 'high' (0) -- these designs used the OLD rule (half band, 50/50),
#                        flagged in alt_rule = 'old_halfband'.
#   first_decision, secs_to_decision, keys_to_decision
#                        as index.html decisionAfterPauseS_: the pause ended unlocking / switching -> 'unlock' / 'switch',
#                        0, 0; otherwise the first main card after the pause that is not a key made by choice (a card
#                        unlocked or the automatic key before one: the moment the cards bar was clicked), the switch
#                        dialog, or giving up; the seconds from the end of the pause (pause_started_at_time +
#                        pause_elapsed_secs) and the keys made by choice in between.
#   key_pauses, key_pause_log
#                        blank: the pause after each key did not exist yet.
#   switches_to_alt, returns_to_main, switch_log
#                        switching could not be undone yet: 1 / 0 / one 'alt' entry when the round switched, 0 / 0 / blank
#                        otherwise (no keys in hand recorded at the switch).
suppressMessages({ library(readxl); library(jsonlite); library(openxlsx) })
a <- commandArgs(TRUE); src <- a[1]; backend <- a[2]; out <- a[3]
b <- paste(readLines(backend, warn = FALSE), collapse = "\n")
hdr <- function(name) { i <- regexpr(paste0("var ", name, " = \\["), b); s <- substr(b, i, nchar(b)); s <- substr(s, 1, regexpr("\\];", s))
  s <- gsub("//[^\n]*", "", s); m <- regmatches(s, gregexpr("'[a-z0-9_]+'", s))[[1]]; gsub("'", "", m) }
H <- list(Meta = hdr("META_HEADER"), Responses = hdr("RESP_HEADER"), Seeds = hdr("SEED_HEADER"))
rd <- function(s) suppressMessages(read_excel(src, sheet = s, col_types = "text"))
num <- function(x) suppressWarnings(as.numeric(x))
tt <- function(x) as.numeric(as.POSIXct(x, format = "%Y-%m-%dT%H:%M:%OS", tz = "UTC"))

r <- rd("Responses"); m <- rd("Meta"); s <- rd("Seeds")
# ── Responses ──
if (!"alt_type" %in% names(r)) { r$alt_type <- ifelse(num(r$alt_good) == 1, "low", ifelse(num(r$alt_good) == 0, "high", NA)); r$alt_rule <- "old_halfband" }
tj <- grep("^tasks_json", names(r), value = TRUE)
dec <- t(sapply(seq_len(nrow(r)), function(k) {
  po <- r$pause_outcome[k]; if (is.na(po) || num(r$alt_revealed[k]) != 1) return(c(NA, NA, NA))
  if (po %in% c("unlock", "switched")) return(c(if (po == "switched") "switch" else "unlock", 0, 0))
  t0 <- tt(r$pause_started_at_time[k]) + num(r$pause_elapsed_secs[k])
  g <- tryCatch(fromJSON(paste(na.omit(unlist(r[k, tj])), collapse = "")), error = function(e) NULL)
  cand <- list()
  if (is.data.frame(g) && nrow(g)) {
    mm <- g[g$phase == "main" & g$step != "key_pre" & tt(g$started_at) >= t0 - 0.5, , drop = FALSE]
    ka <- if ("key_auto" %in% names(mm)) mm$key_auto else rep(NA, nrow(mm))
    nk <- which(!(mm$step == "key" & !is.na(ka) & ka == 0))
    if (length(nk)) cand$unlock <- tt(mm$started_at[nk[1]])
  }
  if (!is.na(r$switch_pressed_at_time[k])) cand$switch <- tt(r$switch_pressed_at_time[k])
  if (!is.na(r$forfeited_at_time[k])) cand$giveup <- tt(r$forfeited_at_time[k])
  if (length(cand)) { w <- names(cand)[which.min(unlist(cand))]; td <- min(unlist(cand)) } else { w <- "none"; td <- tt(r$end_at[k]) }
  keys <- if (is.data.frame(g) && nrow(g) && "key_auto" %in% names(g)) sum(g$phase == "main" & g$step == "key" & !is.na(g$key_auto) & g$key_auto == 0 & tt(g$started_at) >= t0 - 0.5 & tt(g$submitted_at) <= td + 0.5) else NA
  c(w, round(td - t0, 1), keys)
}))
fill <- function(col, v) if (!col %in% names(r) || all(is.na(r[[col]]))) r[[col]] <<- v
fill("first_decision", dec[, 1]); fill("secs_to_decision", num(dec[, 2])); fill("keys_to_decision", num(dec[, 3]))
fill("key_pauses", NA); fill("key_pause_log", NA)
# switching could not be undone yet: at most one switch, no return
sw <- num(r$switched) == 1
fill("switches_to_alt", ifelse(is.na(sw), NA, as.integer(sw)))
fill("returns_to_main", ifelse(is.na(sw), NA, 0L))
fill("switch_log", ifelse(sw %in% TRUE, paste0("alt:", round(num(r$switched_at)), "/0:", r$switched_at_time), NA))
# ── Meta ──
if (!"exit_reason" %in% names(m)) {
  m$exit_reason <- sapply(m$prolific_pid, function(p) { x <- r[r$prolific_pid == p & num(r$is_latest_attempt) == 1 & !grepl("^abandoned", r$outcome_summary), ]
    if (nrow(x) && all(num(x$forfeited) == 1 | num(x$auto_kicked) == 1)) "no_data" else NA })
  m$exit_at <- NA
}
# ── long texts split again in 30,000-character pieces (Excel takes at most 32,767 per cell; the backend now splits so) ──
resplit <- function(d, cols, size = 30000) {
  cols <- cols[cols %in% names(d)]; if (!length(cols)) return(d)
  for (i in seq_len(nrow(d))) { s <- paste(na.omit(unlist(d[i, cols])), collapse = "")
    for (k in seq_along(cols)) { piece <- substr(s, (k - 1) * size + 1, k * size); d[[cols[k]]][i] <- if (nchar(piece)) piece else NA }
    if (nchar(s) > length(cols) * size) warning("row ", i, ": text longer than ", length(cols) * size, " characters, cut") }
  d }
r <- resplit(r, c("tasks_json", paste0("tasks_json_", 2:4)))
m <- resplit(m, c("resume_snapshot_json", paste0("resume_snapshot_json_", 2:8)))
# ── write, the current headers first (extra columns kept at the end) ──
ord <- function(d, h) { for (c in setdiff(h, names(d))) d[[c]] <- NA; d[, c(h, setdiff(names(d), h)), drop = FALSE] }
wb <- createWorkbook()
for (nm in c("Meta", "Responses", "Seeds")) { d <- ord(list(Meta = m, Responses = r, Seeds = s)[[nm]], H[[nm]])
  for (c in names(d)) { v <- num(d[[c]]); if (all(is.na(d[[c]]) | !is.na(v)) && any(!is.na(d[[c]]))) d[[c]] <- v }
  addWorksheet(wb, nm); writeData(wb, nm, as.data.frame(d)) }
saveWorkbook(wb, out, overwrite = TRUE)
cat("written", out, "\n")
cat("Responses", nrow(r), "rows · first_decision:", paste(names(table(dec[, 1])), table(dec[, 1]), collapse = ", "), "\n")
cat("Meta", nrow(m), "rows · exit_reason:", paste(names(table(m$exit_reason, useNA = "ifany")), table(m$exit_reason, useNA = "ifany"), collapse = ", "), "\n")
