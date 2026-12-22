"""Brain extraction in its own process (deepbet needs torch.jit.load, removed in newer PyTorch).
Usage: PYTHONPATH=<folder with torch 2.9> python v4_bet.py list.txt   (lines: input<TAB>mask)"""
import sys, time, torch
from deepbet import run_bet
rows = [l.rstrip("\n").split("\t") for l in open(sys.argv[1])]
torch.set_num_threads(int(sys.argv[2]) if len(sys.argv) > 2 else 2); t = time.time()
for i in range(0, len(rows), 10):
    b = rows[i:i+10]
    run_bet([r[0] for r in b], mask_paths=[r[1] for r in b], no_gpu=not torch.cuda.is_available())
    print(f"brain extraction {i+len(b)}/{len(rows)} ({time.time()-t:.0f}s)", flush=True)
