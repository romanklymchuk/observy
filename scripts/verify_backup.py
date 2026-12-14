"""Verify an Observy archive in a disposable local directory."""
import argparse
import gzip
import json
from pathlib import Path
import re
import shutil
import tarfile
import tempfile
import zlib

MEDIA = r"uploads/(photos/[\w.-]+\.jpe?g|audio/[\w.-]+\.wav)"
INDEX = "data/events.json"


def verify(archive, root):
    # Read through the gzip trailer (CRC), even beyond the tar end marker.
    with tempfile.TemporaryFile(dir=root) as raw, gzip.open(archive) as src:
        while chunk := src.read(1024 * 1024):
            if raw.tell() + len(chunk) > 2**30:
                raise ValueError("Archive exceeds 1 GiB")
            raw.write(chunk)
        raw.seek(0)
        with tarfile.open(fileobj=raw, mode="r:") as tar:
            for i, entry in enumerate(tar):
                name = entry.name
                if (i >= 50000 or not (entry.isdir() or entry.isfile())
                        or name.startswith("/") or ".." in name.split("/")
                        or name.split("/")[0] not in ("data", "uploads")):
                    raise ValueError("Unsafe entry or member limit exceeded")
                if entry.isdir() or (name != INDEX and not re.fullmatch(MEDIA, name)):
                    continue
                if entry.size <= 0 or entry.size > 32 * 1024**2:
                    raise ValueError("Empty or oversized file")
                target = root / name
                target.parent.mkdir(parents=True, exist_ok=True)
                with tar.extractfile(entry) as source, target.open("xb") as out:
                    shutil.copyfileobj(source, out)
                    if out.tell() != entry.size:
                        raise ValueError("Short file")

    events = json.loads((root / INDEX).read_text(encoding="utf-8"))
    if not isinstance(events, list):
        raise ValueError("Invalid event list")
    ids, media = set(), 0
    for row in events:
        key = row.get("id") if isinstance(row, dict) else None
        if not isinstance(key, str) or not key or key in ids:
            raise ValueError("Missing or duplicate event ID")
        ids.add(key)
        found = False
        for field, folder in (("photo_url", "photos"), ("audio_url", "audio")):
            url = row.get(field)
            if url is None:
                continue
            if (not isinstance(url, str) or not url.startswith(f"/uploads/{folder}/")
                    or not re.fullmatch("/" + MEDIA, url)
                    or not (root / url[1:]).is_file()):
                raise ValueError("Invalid or missing media reference")
            media += 1
            found = True
        if not found:
            raise ValueError("Event without media")
    print(f"OK events={len(ids)} media_references={media}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive")
    try:
        with tempfile.TemporaryDirectory() as tmp:
            verify(parser.parse_args().archive, Path(tmp))
    except (OSError, EOFError, tarfile.TarError, ValueError, zlib.error) as error:
        parser.exit(1, f"FAILED ({type(error).__name__}): {error}\n")
