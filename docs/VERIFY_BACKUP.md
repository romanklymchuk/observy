# Check a Cloud MVP backup

Use Python 3.9+ on Linux or macOS with up to 2 GiB of private temporary space.
From the repository root run locally, without sudo.

```sh
python3 scripts/verify_backup.py /path/to/observy.tar.gz
```

Exit 0 reports event and media reference counts. Compare them with the snapshot
at capture time. On failure retain the original and investigate before deploying.
The script reads the gzip stream to EOF, restores only data/events.json and
JPEG/WAV files under uploads/photos and uploads/audio to temporary storage,
checks unique event IDs and nonempty referenced files, then removes its copy.
Limits are 1 GiB expanded tar, 50,000 members and 32 MiB per restored file.
Links are rejected. Status files and configuration are outside scope.
This checks structure, not media decoding, authenticity or API startup.
