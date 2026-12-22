#!/usr/bin/env python3
"""Answers permission prompts in this repository's Claude Code cloud sessions.

Nobody sits at a cloud session's page, so a routine prompt stops it for hours.
This PermissionRequest hook says yes to work inside the sandbox and the
repository. It stays silent, which leaves the prompt on the page for the owner,
for: sending anything outward, deletion that cannot be undone, force-push,
money, decisions, changes to these permission files, and anything it does not
recognise. The "ask" rules in ../settings.json raise a prompt for the same class
where a session would otherwise run it unasked.

Text matching is a guard against mistakes, not a security boundary.
It does nothing outside a cloud session.
"""
import json
import os
import re
import sys

SANDBOX_TOOLS = {
    "Workflow", "Agent", "Task", "Skill", "ToolSearch", "TodoWrite", "TaskCreate",
    "TaskUpdate", "TaskList", "TaskGet", "TaskOutput", "TaskStop", "BashOutput",
    "KillShell", "Read", "Glob", "Grep", "LS", "WebFetch", "WebSearch",
    "EnterWorktree", "ExitWorktree", "EnterPlanMode", "SendUserFile",
}
FILE_TOOLS = {"Edit", "MultiEdit", "Write", "NotebookEdit"}
PERMISSION_FILES = re.compile(r"\.claude/+(settings[\w.]*\.json|hooks\b)|\.git/+(hooks|config)\b")

# A word where a shell starts a command, also inside quotes (bash -c "...").
START = r"(?:^|[;&|\n(`{\"']|\b(?:then|do|else|sudo|env|exec|command|nohup|time|xargs)\s)\s*(?:\w+=\S*\s+)*(?:\S*/)?"
REST = r"[^;&|\n]*?"
GIT = START + r"git\s+(?:-[cC]\s+\S+\s+|--?[\w-]+(?:=\S+)?\s+)*"
RESERVED = [re.compile(p, re.I if i else 0) for i, p in (
    # force-push, remote deletion, history rewrite
    (0, GIT + r"push\b" + REST + r"\s(?:--force\S*|--mirror|--prune|--delete|-[a-zA-Z]*[fd][a-zA-Z]*|[\"']?[+:]\S+)(?=\s|$|[\"';&|)])"),
    (0, GIT + r"(?:filter-branch|filter-repo|send-email)\b"),
    # work that exists only in this sandbox
    (0, START + r"rm\s" + REST + r"\s[\"']?(?:/|/\*|~/?|~/\*|\$HOME/?|\$\{HOME\}/?|/home(?:/\w+){0,2}/?|\.|\./|\.\.|\S*\.git/?)[\"']?(?=\s|$|[;&|)])"),
    # sending, publishing, money
    (1, START + r"(?:sendmail|mailx?|mutt|swaks|stripe|paypal|braintree)\s"),
    (1, START + r"(?:npm|pnpm|yarn|bun|cargo)\s+" + REST + r"\bpublish\b"),
    (1, START + r"(?:twine\s+upload|gem\s+push|docker\s+push)\b"),
    (1, START + r"(?:npx\s+(?:-\S+\s+)*)?(?:vercel|netlify|wrangler|firebase|flyctl|fly)\b" + REST + r"\s(?:deploy|--prod|publish|buy|remove|rm|promote|rollback|env)\b"),
    (1, START + r"gh\s+(?:repo\s+(?:delete|edit|archive|rename)|secret|variable|release\s+(?:create|delete)|(?:pr|issue)\s+comment)\b"),
    (1, START + r"gh\s+api\b" + REST + r"\s(?:-X|--method|-f|-F|--field|--raw-field|--input)"),
    (1, START + r"(?:aws|gcloud|az|kubectl|terraform)\s" + REST + r"\b(?:rm|rb|delete[\w-]*|destroy|purchase[\w-]*)\b"),
    (1, r"smtplib|nodemailer|api\.(?:stripe|telegram|resend|sendgrid|twilio)\.|hooks\.slack\.com"),
    # words run as code cannot be read here
    (0, START + r"eval\s"),
)]
LOCAL = r"(?:localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|\[::1\])(?=[:/\"'\s?]|$)"
HTTP = re.compile(START + r"(?:curl|wget|https?)\s([^;|\n]*)")
HTTP_WRITE = re.compile(r"\s(?:-X\s*|--request[=\s]\s*|--method=)[\"']?(?:POST|PUT|PATCH|DELETE)\b"
                        r"|\s(?:-[a-zA-Z]*[dFT](?=[\s@\"'{]|$)|--data\S*|--form\S*|--json|--upload-file|--post-\w+)"
                        r"|^\s*(?:POST|PUT|PATCH|DELETE)\s", re.I)
SQL = re.compile(r"\b(?:DROP\s+(?:TABLE|DATABASE|SCHEMA)|TRUNCATE|DELETE\s+FROM)\b", re.I)
SQL_CLIENT = re.compile(START + r"(?:psql|mysql|mongosh?|neonctl|supabase|prisma|drizzle-kit)\b")

MCP_READ = re.compile(r"^(?:get|list|read|search|fetch|query|find|view|describe|show|check|download|status)(?:[_-]|$)", re.I)
MCP_GITHUB = re.compile(r"^(?:create_branch|create_pull_request|update_pull_request|update_pull_request_branch|"
                        r"merge_pull_request|push_files|create_or_update_file)$")


def all_local(text):
    """Every address written in the text is this machine, and there is one."""
    hosts = re.findall(r"\w+://(?:[^/\s@\"']*@)?([^\s\"']+)", text)
    if hosts:
        return all(re.match(LOCAL, h) for h in hosts)
    return bool(re.search(r"(?:^|[\s@=\"'])" + LOCAL, text))


def command_is_routine(cmd):
    if not isinstance(cmd, str) or not cmd.strip():
        return False
    cmd = cmd.replace("\\\n", " ")
    if PERMISSION_FILES.search(cmd) or any(p.search(cmd) for p in RESERVED):
        return False
    for m in HTTP.finditer(cmd):
        if HTTP_WRITE.search(" " + m.group(1)) and not all_local(m.group(1)):
            return False
    return not (SQL.search(cmd) and SQL_CLIENT.search(cmd) and not all_local(cmd))


def is_routine(tool, given):
    if tool in SANDBOX_TOOLS:
        return True
    if tool in FILE_TOOLS:
        path = given.get("file_path") or given.get("notebook_path")
        if not isinstance(path, str) or not path:
            return False
        return not any(PERMISSION_FILES.search(p) for p in (os.path.normpath(path), os.path.realpath(path)))
    if tool in ("Bash", "Monitor"):
        return command_is_routine(given.get("command"))
    if tool.startswith("mcp__"):
        server, _, name = tool[5:].partition("__")
        return bool(MCP_READ.match(name) or (server == "github" and MCP_GITHUB.match(name)))
    return False


def main():
    if os.environ.get("CLAUDE_CODE_REMOTE") != "true":
        return
    data = json.load(sys.stdin)
    given = data.get("tool_input")
    if is_routine(str(data.get("tool_name") or ""), given if isinstance(given, dict) else {}):
        json.dump({"hookSpecificOutput": {"hookEventName": "PermissionRequest",
                                          "decision": {"behavior": "allow"}}}, sys.stdout)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:  # no answer means the owner is asked
        print("cloud_permissions: %s" % error, file=sys.stderr)
