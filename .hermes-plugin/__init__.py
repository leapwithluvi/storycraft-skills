"""StoryCraft plugin for Hermes Agent.

Registers every skill with Hermes' native skill loader and injects the
using-storycraft bootstrap on the first turn of each session.

Adapted from obra/superpowers (MIT, Copyright (c) 2025 Jesse Vincent).
See THIRD_PARTY_NOTICES.md for the full license text.
"""
import os
import re
from pathlib import Path

BOOTSTRAP_MARKER = "storycraft:using-storycraft bootstrap for hermes"


def _skills_dir() -> str:
    """Locate the skills/ tree for either supported install layout.

    - git-clone install: the plugin dir is the repo root, so `.hermes-plugin/`
      and `skills/` are siblings and this module resolves `../skills`.
    - flattened install (plugin files copied to the plugin dir root): `skills/`
      sits next to this module.

    Raises loudly when neither matches: a bootstrap that silently skips is how
    a broken install masquerades as a working one.
    """
    here = os.path.dirname(os.path.realpath(__file__))
    candidates = (
        os.path.realpath(os.path.join(here, "..", "skills")),
        os.path.realpath(os.path.join(here, "skills")),
    )
    for cand in candidates:
        if os.path.isfile(os.path.join(cand, "using-storycraft", "SKILL.md")):
            return cand
    raise RuntimeError(
        "storycraft plugin: cannot find the skills/ tree "
        f"(looked at {candidates}). Reinstall the plugin."
    )


def _strip_frontmatter(content: str) -> str:
    match = re.match(r"^---\n[\s\S]*?\n---\n([\s\S]*)$", content)
    return (match.group(1) if match else content).strip()


def _frontmatter_value(content: str, key: str) -> str:
    """Return a flat ``key: value`` scalar from a SKILL.md frontmatter block.

    Hermes reads a skill's description from ``register_skill``'s ``description``
    argument, which defaults to "". Skill frontmatter is a flat block of
    single-line scalars, so a line scan covers it without a YAML dependency.
    """
    match = re.match(r"^---\n([\s\S]*?)\n---\n", content)
    if not match:
        return ""
    for line in match.group(1).splitlines():
        name, sep, value = line.partition(":")
        if sep and name.strip() == key:
            return value.strip().strip("\"'")
    return ""


def _build_bootstrap(skills_dir: str) -> str:
    with open(
        os.path.join(skills_dir, "using-storycraft", "SKILL.md"),
        encoding="utf-8",
    ) as f:
        body = _strip_frontmatter(f.read())

    return (
        f"<EXTREMELY_IMPORTANT>\n"
        f"{BOOTSTRAP_MARKER}\n\n"
        f"StoryCraft skills are active.\n\n"
        f"The using-storycraft skill content is included below and is already "
        f"loaded for this Hermes session. Follow it now. "
        f"Do not try to load using-storycraft again.\n\n"
        f"{body}\n\n"
        f"## Loading StoryCraft Skills on Hermes\n\n"
        f"StoryCraft skills are registered with Hermes' native skill loader: "
        f'invoke one with `skill_view("storycraft:skill-name")` '
        f'(for example `skill_view("storycraft:novel-brainstorming")`). '
        f"If a namespaced lookup returns 'not found', read the skill file "
        f"directly instead:\n"
        f'`read_file("{skills_dir}/skill-name/SKILL.md")`\n\n'
        f"The StoryCraft skills directory is: `{skills_dir}`\n"
        f"StoryCraft plugin directory: {os.path.dirname(skills_dir)}\n"
        f"A skill's references/ links resolve against {skills_dir}/<skill-name>/ "
        f"and the project templates live in {os.path.dirname(skills_dir)}/templates/.\n"
        f"</EXTREMELY_IMPORTANT>"
    )


def register(ctx):
    skills_dir = _skills_dir()
    bootstrap = _build_bootstrap(skills_dir)

    # register_skill requires a pathlib.Path; a str raises AttributeError and
    # Hermes silently disables the whole plugin.
    for name in sorted(os.listdir(skills_dir)):
        skill_md = os.path.join(skills_dir, name, "SKILL.md")
        if os.path.isfile(skill_md):
            with open(skill_md, encoding="utf-8") as f:
                description = _frontmatter_value(f.read(), "description")
            ctx.register_skill(name, Path(skill_md), description=description)

    # pre_llm_call returning {"context": ...} is the documented injection path.
    # delegate_task children run with platform="subagent" and an empty history,
    # so skip them to avoid injecting the controller bootstrap into every child.
    def pre_llm_call(
        session_id=None,
        user_message=None,
        conversation_history=None,
        is_first_turn=None,
        model=None,
        platform=None,
        **kwargs,
    ):
        if is_first_turn and platform != "subagent":
            return {"context": bootstrap}
        return None

    ctx.register_hook("pre_llm_call", pre_llm_call)
