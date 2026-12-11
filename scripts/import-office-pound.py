"""Import IPSA annual costs as integer pence for the card's £1 comparison."""
import csv
import io
import json
from decimal import Decimal
from pathlib import Path
from urllib.request import urlopen

root = Path(__file__).resolve().parents[1] / 'public/mp-directory'
source = 'https://www.theipsa.org.uk/api/download?type=totalSpend&year=25_26'
fields = ['Staffing spend', 'Office spend', 'Accommodation spend', 'Winding-up spend', 'Travel and subsistence (uncapped)', 'Other costs (uncapped)']
current = {str(m['id']) for m in json.loads((root / 'members.json').read_text())['members']}
with urlopen(source, timeout=30) as response:
    rows = csv.DictReader(io.StringIO(response.read().decode('utf-8-sig')))
    members = {}
    for row in rows:
        member = row['pID'].strip()
        if member not in current:
            continue
        if member in members:
            raise ValueError(f'Duplicate IPSA member ID: {member}')
        values = [None if row[f].strip() in ('N/A', '') else int(Decimal(row[f].strip().replace('£', '').replace(',', '')) * 100) for f in fields]
        members[member] = {'total': sum(v for v in values if v is not None), 'staff': values[0]}
(root / 'office-pound.json').write_text(json.dumps({'year': '2025–26', 'source': source, 'members': members}, separators=(',', ':'))+'\n')
print(f'Imported {len(members)} current members with FY 2025–26 spending records.')
