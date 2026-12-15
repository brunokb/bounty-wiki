#!/bin/bash
cd "$(dirname "$0")"
export PYTHONUNBUFFERED=1
if [ ! -x app/bin/ocr ]; then
  echo "Setting up the photo reader. This happens once."
  mkdir -p app/bin
  swiftc -O -framework Vision -framework AppKit -o app/bin/ocr app/ocr.swift || {
    echo "Could not build the photo reader. Install the Xcode command line tools and try again."
    exit 1
  }
fi
exec python3 app/server.py --open
