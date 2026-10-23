"""Fixed isolated entry; immutable application layout preserves upstream hashes."""
import os
import sys

if not sys.flags.isolated or sys.version_info[:3] != (3, 14, 5) or os.getuid() != 39431 or len(sys.argv) != 1:
    raise SystemExit('publication integration: invalid execution boundary')

# Fixed root-owned source tree, never PYTHONPATH/current-directory/user input.
sys.path.insert(0, '/opt/digital-twin/application/services/knowledge/src')
from knowledge.publication_integration import main

raise SystemExit(main())
