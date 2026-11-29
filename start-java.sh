#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p backend/out
javac -encoding UTF-8 -cp 'backend/lib/*' -d backend/out backend/src/com/retrace/*.java
exec java -cp 'backend/out:backend/lib/*' com.retrace.ReTraceApplication
