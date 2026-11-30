#!/bin/bash
OUTPUT_FILE="audit_modul_order_quote.txt"
> "$OUTPUT_FILE"

# Daftar pola file untuk Modul Quotation & Entry Order (Desktop, Mobile, Dialog, Hooks/State)
FILES=$(find src -type f \( \
  -name "*Quote*" -o -name "*quote*" -o \
  -name "*Order*" -o -name "*order*" \
\) ! -name "*.test.*" ! -name "*.spec.*" | sort)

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

echo "Selesai! Seluruh kode telah digabungkan ke: $OUTPUT_FILE"
ls -lh "$OUTPUT_FILE"
