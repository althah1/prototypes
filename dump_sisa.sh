#!/bin/bash
OUTPUT_FILE="audit_sisa_kode_sfa.txt"
> "$OUTPUT_FILE"

# Kumpulkan file store, tasks, audit, prospek, routes/gps, billing/invoice, dan master data
FILES=$(find src -type f \( \
  -path "*/store/*" -o \
  -path "*/tasks/*" -o \
  -path "*/audit/*" -o \
  -path "*/billing/*" -o \
  -path "*/routes/*" -o \
  -path "*/master/*" -o \
  -name "*task*" -o -name "*Task*" -o \
  -name "*audit*" -o -name "*Audit*" -o \
  -name "*invoice*" -o -name "*Invoice*" -o \
  -name "*gudang*" -o -name "*Gudang*" \
\) ! -name "*.test.*" ! -name "*.spec.*" | sort -u)

echo "=== DAFTAR FILE TERDETEKSI ===" >> "$OUTPUT_FILE"
echo "$FILES" >> "$OUTPUT_FILE"
echo -e "\n========================================\n" >> "$OUTPUT_FILE"

for f in $FILES; do
    echo "========================================" >> "$OUTPUT_FILE"
    echo "FILE PATH: $f" >> "$OUTPUT_FILE"
    echo "========================================" >> "$OUTPUT_FILE"
    cat "$f" >> "$OUTPUT_FILE"
    echo -e "\n\n" >> "$OUTPUT_FILE"
done

echo "Selesai! Sisa kode telah digabungkan ke: $OUTPUT_FILE"
ls -lh "$OUTPUT_FILE"
