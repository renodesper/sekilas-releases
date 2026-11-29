#!/usr/bin/env python3
"""Pushes the latest GitHub Actions runs of one repository to a Sekilas list card.

Uses only the standard library and GitHub's public API without a token, so the repository must be public and
GitHub's limit for anonymous calls (60 an hour) applies. Sekilas runs this when it starts, when the Mac wakes and when
the island opens (at most once a minute).
"""
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

WIDGET_ID = os.environ["SEKILAS_WIDGET_ID"]
REPO = os.environ.get("SEKILAS_SETTING_REPO", "").strip()
BRANCH = os.environ.get("SEKILAS_SETTING_BRANCH", "").strip()
LAST_SEEN = ".last-failure"  # in the widget's folder, which is the working directory

TINTS = {"success": "green", "failure": "red", "timed_out": "red", "cancelled": "gray", "skipped": "gray"}


def sekilas(*args: str) -> None:
    command = shutil.which("sekilas")
    if command is None:
        sys.exit("sekilas is not on the PATH")
    subprocess.run([command, *args], check=True)


def push(rows: list[dict], failing: int = 0, tint: str = "blue") -> None:
    state = {"template": "list", "rows": rows, "tint": tint, "actions": ["open"], "active": failing > 0}
    if failing:
        state["glyphText"] = str(failing)
    sekilas("set", WIDGET_ID, "--json", json.dumps(state))


def fetch_runs() -> list[dict]:
    query = {"per_page": "4"}
    if BRANCH:
        query["branch"] = BRANCH
    url = f"https://api.github.com/repos/{REPO}/actions/runs?" + urllib.parse.urlencode(query)
    request = urllib.request.Request(url, headers={"Accept": "application/vnd.github+json", "User-Agent": "sekilas-ci-status-example"})
    with urllib.request.urlopen(request, timeout=10) as response:
        return json.load(response)["workflow_runs"]


def main() -> None:
    if not re.fullmatch(r"[\w.-]+/[\w.-]+", REPO):
        push([{"title": "Set a repository", "subtitle": "Settings → Widgets → CI status", "tint": "gray"}])
        return
    try:
        runs = fetch_runs()
    except urllib.error.HTTPError as error:
        reason = "Not found: is it public?" if error.code == 404 else f"GitHub said {error.code}"
        push([{"title": "Cannot read runs", "subtitle": reason, "tint": "gray"}])
        return
    except (urllib.error.URLError, TimeoutError):
        push([{"title": "Cannot reach GitHub", "subtitle": "Will try again when the island opens", "tint": "gray"}])
        return

    rows = []
    for run in runs:
        outcome = run.get("conclusion") or run.get("status") or "unknown"
        rows.append({
            "title": (run.get("name") or "Workflow")[:60],
            "subtitle": f"{run.get('head_branch', '')} · {outcome.replace('_', ' ')}"[:60],
            "time": run["updated_at"],
            "tint": "orange" if run.get("conclusion") is None else TINTS.get(outcome, "gray"),
        })
    failing = sum(1 for run in runs if run.get("conclusion") in ("failure", "timed_out"))
    push(rows or [{"title": "No runs yet", "tint": "gray"}], failing, "red" if failing else "green")

    # A peek only for a failure that has not been announced yet.
    newest = runs[0] if runs else None
    if newest and newest.get("conclusion") == "failure":
        marker = str(newest["id"])
        seen = open(LAST_SEEN).read().strip() if os.path.exists(LAST_SEEN) else ""
        if marker != seen:
            with open(LAST_SEEN, "w") as file:
                file.write(marker)
            sekilas("peek", WIDGET_ID, f"{newest.get('name', 'A run')} failed on {newest.get('head_branch', '')}", "--action", "open")


main()
