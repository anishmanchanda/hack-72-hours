#!/bin/sh
cd "$(dirname "$0")" && node --test tests/test.js && node tests/notes.js
