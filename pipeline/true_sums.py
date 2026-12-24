"""Stop a script whose Python and numpy would give wrong results.

Python 3.14 with numpy 2.2 overwrites large local arrays in the middle of a
sum, without an error. Import this next to numpy; it tries one such sum.
"""
import sys
import numpy as np


def _holds():
    b = np.full(65536, 2.0)
    c = b * 3 + b * 4
    d = (b + 1) * (b - 1)
    return b[7] == 2 and c[7] == 14 and d[7] == 3


if not _holds():
    sys.exit(f"Python {sys.version.split()[0]} with numpy {np.__version__} gives wrong sums here. Use python3.11.")
