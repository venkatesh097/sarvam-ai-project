from dataclasses import dataclass


@dataclass(frozen=True)
class LanguageConfig:
    """Language metadata and verified bulbul:v4-flash persona speaker."""

    code: str
    display_name: str
    native_script: str
    speaker: str


DEFAULT_LANGUAGE_CODE = "hi-IN"

# Speaker IDs are verified bulbul:v4-flash personas from .agents/skills/text-to-speech/SKILL.md.
# Note: ml-IN and od-IN have no dedicated v4 persona tags, so they use the default v4 persona
# ("shubh_enhi_ads") with their BCP-47 language_code set on TTS requests.
SUPPORTED_LANGUAGES: dict[str, LanguageConfig] = {
    "hi-IN": LanguageConfig(
        code="hi-IN",
        display_name="Hindi",
        native_script="Devanagari",
        speaker="aparna_hi_customer",
    ),
    "ta-IN": LanguageConfig(
        code="ta-IN",
        display_name="Tamil",
        native_script="Tamil",
        speaker="gokul_ta_narration",
    ),
    "te-IN": LanguageConfig(
        code="te-IN",
        display_name="Telugu",
        native_script="Telugu",
        speaker="kavitha_te_conversation",
    ),
    "kn-IN": LanguageConfig(
        code="kn-IN",
        display_name="Kannada",
        native_script="Kannada",
        speaker="chaitra_kn_conversation",
    ),
    "ml-IN": LanguageConfig(
        code="ml-IN",
        display_name="Malayalam",
        native_script="Malayalam",
        speaker="shubh_enhi_ads",
    ),
    "mr-IN": LanguageConfig(
        code="mr-IN",
        display_name="Marathi",
        native_script="Devanagari",
        speaker="ishita_mr_conversational",
    ),
    "bn-IN": LanguageConfig(
        code="bn-IN",
        display_name="Bengali",
        native_script="Bengali",
        speaker="roopa_bn_conversational",
    ),
    "gu-IN": LanguageConfig(
        code="gu-IN",
        display_name="Gujarati",
        native_script="Gujarati",
        speaker="bhavik_gu_conversation",
    ),
    "pa-IN": LanguageConfig(
        code="pa-IN",
        display_name="Punjabi",
        native_script="Gurmukhi",
        speaker="anand_pa_conversation",
    ),
    "od-IN": LanguageConfig(
        code="od-IN",
        display_name="Odia",
        native_script="Odia",
        speaker="shubh_enhi_ads",
    ),
    "en-IN": LanguageConfig(
        code="en-IN",
        display_name="English",
        native_script="Latin",
        speaker="simran_en_customer",
    ),
}

_NORMALIZED_LOOKUP: dict[str, LanguageConfig] = {
    code.lower(): cfg for code, cfg in SUPPORTED_LANGUAGES.items()
}


def resolve_supported_language_code(language_code: str | None) -> str | None:
    """Return canonical BCP-47 code if supported, else None."""
    if not language_code:
        return None
    normalized = language_code.strip().replace("_", "-").lower()
    cfg = _NORMALIZED_LOOKUP.get(normalized)
    return cfg.code if cfg else None


def get_language_config(language_code: str | None) -> LanguageConfig:
    """Return language config for a BCP-47 code, defaulting safely to hi-IN."""
    if not language_code:
        return SUPPORTED_LANGUAGES[DEFAULT_LANGUAGE_CODE]
    normalized = language_code.strip().replace("_", "-").lower()
    return _NORMALIZED_LOOKUP.get(normalized, SUPPORTED_LANGUAGES[DEFAULT_LANGUAGE_CODE])


def list_languages() -> list[dict[str, str]]:
    """Return serializable metadata for all supported languages."""
    return [
        {
            "code": cfg.code,
            "display_name": cfg.display_name,
            "native_script": cfg.native_script,
            "speaker": cfg.speaker,
        }
        for cfg in SUPPORTED_LANGUAGES.values()
    ]
