#!/bin/sh
# Download OSHA's 2024 case reports (95 MB zipped) and the coded severe-injury reports (57 MB).
set -e
cd "$(dirname "$0")/../data"
get() { [ -d "$2" ] || git clone --depth 1 --filter=blob:none --no-checkout -q "https://github.com/$1" "$2"; git -C "$2" checkout -q HEAD -- "$3"; }
get Jafetsalo/OSHAInjuryData2024 cases "ITA_Case_Detail_Data_2024_through_04-30-2025.zip"
get elliotherrera/osha-severe-injury-reports severe "January2015toNovember2025.csv"
echo ready
