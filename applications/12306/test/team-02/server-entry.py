"""Trace an isolated application copy without modifying its source files."""
import json
import os
from pathlib import Path
import runpy
import sys
import trace

backend = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(backend))
import app

original_dispatch = app.dispatch
counts = {}

def traced_dispatch(*args, **kwargs):
    tracer = trace.Trace(count=True, trace=False)
    try:
        return tracer.runfunc(original_dispatch, *args, **kwargs)
    finally:
        for (filename, line), hits in tracer.results().counts.items():
            if Path(filename).resolve() == backend / 'app.py':
                key = str(line)
                counts[key] = counts.get(key, 0) + hits
        destination = Path(os.environ['TEAM02_COVERAGE'])
        temporary = destination.with_suffix('.tmp')
        temporary.write_text(json.dumps(counts, indent=2), encoding='utf-8')
        temporary.replace(destination)

app.dispatch = traced_dispatch
runpy.run_path(str(backend / 'server.py'), run_name='__main__')
