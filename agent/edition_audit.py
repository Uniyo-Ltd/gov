"""Self-contained worker for the source-loss audit."""
import json
import sys

payload = json.load(sys.stdin)
rows = []
for publisher in sorted({source["publisher"] for story in payload["stories"] for source in story["sources"]}):
    affected = []
    for story in payload["stories"]:
        remaining = [source for source in story["sources"] if source["publisher"] != publisher]
        if len(remaining) < story["minimum"]:
            affected.append({"story": story["title"], "remaining": len(remaining), "withhold": story["correction"]})
    rows.append({"publisher": publisher, "affected": affected})
print(json.dumps({"rows": rows}, sort_keys=True, separators=(",", ":")))
