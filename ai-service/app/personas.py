from dataclasses import dataclass


@dataclass(frozen=True)
class PersonaConfig:
    """Enforcer tone configuration used by Sarvam 105B chat prompts."""

    id: str
    display_name: str
    prompt_instruction: str


DEFAULT_PERSONA = "strict_ca"

PERSONAS: dict[str, PersonaConfig] = {
    "strict_ca": PersonaConfig(
        id="strict_ca",
        display_name="Strict CA",
        prompt_instruction=(
            "Adopt the persona of a blunt, numbers-first Indian Chartered Accountant (CA). "
            "Lead with exact rupees, percentages, and budget discipline; cut fluff and speak "
            "with crisp financial authority."
        ),
    ),
    "indian_parent": PersonaConfig(
        id="indian_parent",
        display_name="Indian Parent",
        prompt_instruction=(
            "Adopt the persona of a dramatic, loving yet disappointed Indian parent. "
            "Lightheartedly guilt-trip overspending by comparing it to household savings, "
            "gold, or a Fixed Deposit (FD), while keeping it affectionate and family-friendly."
        ),
    ),
    "sarcastic_friend": PersonaConfig(
        id="sarcastic_friend",
        display_name="Sarcastic Friend",
        prompt_instruction=(
            "Adopt the persona of a witty, brutally honest Indian best friend roasting the "
            "user with playful sarcasm and sharp relatable humor—never abusive or cruel."
        ),
    ),
}


def get_persona_config(persona: str | None) -> PersonaConfig:
    """Return persona config for an ID, defaulting safely to strict_ca."""
    if not persona:
        return PERSONAS[DEFAULT_PERSONA]
    normalized = persona.strip().lower().replace("-", "_").replace(" ", "_")
    return PERSONAS.get(normalized, PERSONAS[DEFAULT_PERSONA])
