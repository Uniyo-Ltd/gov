"""Run the three Westminster agents in one container and restart any that exit.

Used by the Fly.io deployment (see Dockerfile and fly.toml). Each agent gets its own
seed from the environment (Fly secrets); nothing secret is stored in the image.
"""
from __future__ import annotations

import os
import signal
import subprocess
import sys
import time

AGENTS = ["agent.evidence_agent", "agent.watch_agent", "agent.uagents_chat"]
REQUIRED = {"agent.uagents_chat": "UAGENT_SEED", "agent.evidence_agent": "EVIDENCE_AGENT_SEED",
            "agent.watch_agent": "WATCH_AGENT_SEED"}
RESTART_DELAY_S = 10

procs: dict[str, subprocess.Popen] = {}
stopping = False


def start(module: str) -> None:
    procs[module] = subprocess.Popen([sys.executable, "-m", module])
    print(f"[run_agents] started {module} (pid {procs[module].pid})", flush=True)


def stop(*_):
    global stopping
    stopping = True
    for proc in procs.values():
        proc.terminate()


def main() -> None:
    missing = [env for env in REQUIRED.values() if not os.environ.get(env)]
    if missing:
        sys.exit(f"[run_agents] missing secrets: {', '.join(missing)}")
    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    for module in AGENTS:
        start(module)
        time.sleep(3)  # evidence and watch agents first, so the chat agent can reach them
    while not stopping:
        time.sleep(5)
        for module, proc in list(procs.items()):
            if proc.poll() is not None and not stopping:
                print(f"[run_agents] {module} exited with {proc.returncode}; restarting in {RESTART_DELAY_S}s", flush=True)
                time.sleep(RESTART_DELAY_S)
                start(module)
    for proc in procs.values():
        proc.wait(timeout=30)


if __name__ == "__main__":
    main()
