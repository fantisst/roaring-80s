import { fromEnv } "mo:caffeineai-inference-client/Config";
import ChatApi "mo:caffeineai-inference-client/Apis/ChatApi";
import ChatCompletionRequest "mo:caffeineai-inference-client/Models/ChatCompletionRequest";
import ChatCompletionRequestMessageOneOf "mo:caffeineai-inference-client/Models/ChatCompletionRequestMessageOneOf";
import ChatCompletionRequestMessageOneOf2 "mo:caffeineai-inference-client/Models/ChatCompletionRequestMessageOneOf2";
import Char "mo:core/Char";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Result "mo:core/Result";
import Text "mo:core/Text";
import Time "mo:core/Time";

mixin () {
  // Accepted generations within the last hour, shared by every caller.
  // Transient: a deploy resets the usage window.
  transient var recentGenerations : [(Principal, Int)] = [];

  func posterSystemPrompt() : Text {
    [
      "You write title cards for rough, retro 1980s film studio opening sequences: chrome metal letters, laser sweeps, starfields and glowing grid horizons, printed on worn VHS-era film stock.",
      "Reply with ONLY one JSON object, no markdown, no commentary, with exactly these keys:",
      "{\"headline\": string, \"subtitle\": string, \"tagline\": string, \"palette\": string[], \"motif\": string, \"scene\": string}",
      "Rules:",
      "- Write headline, subtitle and tagline in the SAME language as the user's text (Chinese input gives Chinese titles, English gives English, and so on).",
      "- headline: a short punchy movie title, at most 24 characters (at most 8 for CJK text). subtitle: at most 40 characters, like a studio credit or sequel line. tagline: at most 32 characters, like a trailer slogan.",
      "- palette: 3 to 5 slightly faded, saturated 80s colours as #rrggbb hex strings (chrome blue, magenta, sunset orange, laser cyan and similar).",
      "- motif: exactly one of sun, palm, stars, grid, geometric, arcade, whichever best fits the subject.",
      "- scene: ALWAYS written in English, at most 300 characters. A visual scene description of the poster subject for a text-to-image model: describe the subject and the composition only (what is in the foreground, background, horizon, sky). Do NOT mention any words, letters, titles, logos, captions or text to draw, and do not describe the art style.",
      "- The user's text may be a tag, a sentence or a detailed description; use it as the subject.",
    ].values().join("\n");
  };

  func posterUserPrompt(subject : Text, variantSeed : Nat) : Text {
    let angles = [
      "an epic space-adventure studio opening, vast starfield and a lone hero subject",
      "a neon action thriller opening, speeding subject over a laser grid at night",
      "a sci-fi blockbuster opening, chrome subject rising over a glowing grid horizon",
      "a sunset adventure opening, subject silhouetted against a giant striped sun",
      "a mysterious cult-classic opening, subject half hidden in fog under laser beams",
      "a fun family-movie opening, playful subject bouncing across a retro arcade world",
    ];
    let angle = angles[variantSeed % angles.size()];
    "Subject: " # subject # "\n\nVariant number " # variantSeed.toText() # ". Creative take: " # angle # ". Make this variant clearly different in title wording, palette, motif and scene composition from other variants.";
  };

  public shared ({ caller }) func generatePosterCopy(input : Text, variantSeed : Nat) : async Result.Result<Text, Text> {
    let subject = input.trim(#predicate(Char.isWhitespace));
    if (subject.size() == 0) {
      return #err("Type a tag or a sentence first.");
    };
    if (subject.size() > 500) {
      return #err("That text is too long for the poster press. Please keep it under 500 characters.");
    };

    let now = Time.now();
    let hourNs : Int = 3_600_000_000_000;
    let cooldownNs : Int = 5_000_000_000;
    let recent = recentGenerations.filter(func((_, at)) = at > now - hourNs);
    recentGenerations := recent;
    if (recent.size() >= 60) {
      return #err("Hourly print limit reached: the poster press is busy. Please try again in a few minutes.");
    };
    // Anonymous visitors share one principal, so the per-caller cooldown applies to signed-in callers only.
    if (not caller.isAnonymous() and recent.any(func((p, at)) = p == caller and at > now - cooldownNs)) {
      return #err("Print speed limit: wait a few seconds before printing another poster.");
    };
    // Reserve the slot before the outcall so concurrent calls count against the limit.
    recentGenerations := recent.concat([(caller, now)]);

    let failure = "The printer jammed: no poster copy came back. Please try again.";
    let config = fromEnv<system>();
    let systemMessage = ChatCompletionRequestMessageOneOf.JSON.init({
      content = #string(posterSystemPrompt());
      role = #system_;
    });
    let userMessage = ChatCompletionRequestMessageOneOf2.JSON.init({
      content = #string(posterUserPrompt(subject, variantSeed));
      role = #user;
    });
    let request = {
      ChatCompletionRequest.JSON.init({
        messages = [#system_(systemMessage), #user(userMessage)];
        model = "router";
      }) with temperature = ?1.0
    };
    try {
      let response = await* ChatApi.createChatCompletion(config, request);
      if (response.choices.size() == 0) {
        return #err(failure);
      };
      let content = (response.choices[0].message.content ?? "").trim(#predicate(Char.isWhitespace));
      if (content.size() == 0) { #err(failure) } else { #ok(content) };
    } catch (_) {
      #err("Could not reach the poster press. Please try again.");
    };
  };
};
