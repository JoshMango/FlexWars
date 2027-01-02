import React, { useState } from "react";
import { View, TextInput } from "react-native";
import { Button, T, Icon, Label, useTheme, Action, mint, onMint } from "./ui";
import { Pressable, Bounce } from "./feedback";
import type { Screen } from "./Battle";
import {
  budget,
  DAILY,
  deckCode,
  libraryJSON,
  MAX_INPUT,
  parseNotes,
  quiz,
  readDeckCode,
  readLibrary,
  settleQuiz,
  type StudyDeck,
} from "../data/study";

type Page = "library" | "edit" | "deck" | "flip" | "quiz" | "share" | "delete";
export function Study({ s, save, user }: Screen & { user?: string }) {
  const key = "flexwars.decks." + (user ?? "guest");
  const { u, accent, muted, panel, pink, training, bg, ink, line } = useTheme();
  const [library, setLibrary] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return { raw, decks: readLibrary(raw) };
    } catch {
      return null;
    }
  });
  const [page, open] = useState<Page>("library"),
    [index, select] = useState(-1);
  const [draft, edit] = useState<StudyDeck>({ name: "", cards: [] });
  const [notes, paste] = useState(""),
    [error, warn] = useState(""),
    [copied, copy] = useState(false);
  const [step, advance] = useState(0),
    [back, flip] = useState(false);
  const [round, ask] = useState<ReturnType<typeof quiz>>([]),
    [answers, pick] = useState<string[]>([]);
  const [receipt, expectId] = useState(0);
  const [clock, tick] = useState(Date.now);
  React.useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  if (!library)
    return (
      <View style={u.pad}>
        <T>
          Can’t open this browser’s study library. Check storage permissions.
          Existing decks are untouched.
        </T>
      </View>
    );
  const { decks, raw } = library,
    deck = decks[index];
  const go = (to: Page) => {
    warn("");
    open(to);
    copy(false);
  };
  function attempt(work: () => void) {
    warn("");
    try {
      work();
    } catch (e) {
      warn(
        e instanceof Error
          ? e.message
          : "Unable to save. Check browser storage.",
      );
    }
  }
  function store(next: StudyDeck[]) {
    const json = libraryJSON(next);
    if (localStorage.getItem(key) !== raw)
      throw Error(
        "Decks changed in another tab. Reopen Study decks to load them.",
      );
    localStorage.setItem(key, json);
    setLibrary({ decks: readLibrary(json), raw: json });
  }
  function editor(value: StudyDeck) {
    edit(value);
    paste("");
    go("edit");
  }
  function addNotes() {
    if (notes.trim().startsWith("SD1-")) {
      if (draft.cards.length)
        throw Error("Import a code into a new, empty deck.");
      edit(readDeckCode(notes.trim()));
    } else {
      const cards = [...draft.cards, ...parseNotes(notes)];
      if (cards.length > 40) throw Error("Use up to 40 cards per deck.");
      edit({ ...draft, cards });
    }
    paste("");
  }
  const input = (
    label: string,
    value: string,
    change: (v: string) => void,
    maxLength: number,
    multiline = false,
  ) => (
    <TextInput
      accessibilityLabel={label}
      placeholder={label}
      placeholderTextColor={muted}
      style={[
        u.field,
        multiline && {
          minHeight: 112,
          paddingVertical: 12,
          textAlignVertical: "top",
        },
      ]}
      value={value}
      multiline={multiline}
      maxLength={maxLength}
      onChangeText={change}
    />
  );
  const remaining = DAILY - budget(s, clock).points;
  const result = s.receipts.find((r) => r.mode === "Study" && r.id === receipt);
  const card = deck?.cards[step],
    q = round[step],
    answer = answers[step];
  const showCode = page === "share" ? deckCode(deck) : "";
  const close = () => go(page === "deck" || !deck ? "library" : "deck");
  return (
    <View style={[u.pad, { gap: 16 }]}>
      <View style={u.row}>
        <View style={{ flex: 1, gap: 4 }}>
          <Label color={accent}>
            {page === "library"
              ? "Saved in this browser"
              : page === "edit"
                ? "Study decks"
                : deck?.name}
          </Label>
          <T face="title" size={31}>
            {page === "library"
              ? "My decks"
              : page === "edit"
                ? deck
                  ? "Edit deck"
                  : "New deck"
                : page === "deck"
                  ? deck.name
                  : page === "flip"
                    ? "Flashcards"
                    : page === "quiz"
                      ? "Quick quiz"
                      : page === "share"
                        ? "Share deck"
                        : "Delete deck?"}
          </T>
        </View>
        {page !== "library" && (
          <Action id="close" label="Close study view" go={close} />
        )}
      </View>
      {page === "library" && (
        <>
          <View
            style={[
              u.card,
              {
                borderWidth: 0,
                backgroundColor: training,
                padding: 22,
                gap: 18,
              },
            ]}
          >
            <View style={[u.row, { justifyContent: "flex-start", gap: 16 }]}>
              <View
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: mint,
                  transform: [{ rotate: "-9deg" }],
                }}
              >
                <Icon id="cards" size={30} color={onMint} />
              </View>
              <View style={{ flex: 1, gap: 5 }}>
                <T face="title" size={22}>
                  Study your own notes
                </T>
                <T>
                  Paste notes, write flashcards or import a friend’s SD1 code.
                </T>
              </View>
            </View>
            <Button
              title="New deck"
              icon="Create"
              onPress={() => {
                select(-1);
                editor({ name: "", cards: [] });
              }}
            />
          </View>
          <T color={muted}>
            {remaining} of {DAILY} study Points left to earn today. Each correct
            card pays once a day.
          </T>
          {decks.map((d, i) => (
            <Pressable
              key={d.name}
              accessibilityRole="button"
              accessibilityLabel={"Open " + d.name}
              style={[u.card, u.row]}
              onPress={() => {
                select(i);
                go("deck");
              }}
            >
              <Icon id="book" color={accent} />
              <View style={{ flex: 1 }}>
                <T face="title" size={21}>
                  {d.name}
                </T>
                <T color={muted}>{d.cards.length} cards</T>
              </View>
              <Icon id="next" color={accent} />
            </Pressable>
          ))}
        </>
      )}
      {page === "edit" && (
        <>
          {input(
            "Deck name",
            draft.name,
            (name) => edit({ ...draft, name }),
            48,
          )}
          <T color={muted}>
            One pair per line, like “Mars: Red planet”. You can also use Q: and
            A: on separate lines or hide a word with {"{{braces}}"}.
          </T>
          {input("Paste notes or SD1 code", notes, paste, MAX_INPUT + 1, true)}
          <Button
            title="Preview notes"
            color={panel}
            disabled={!notes.trim()}
            onPress={() => attempt(addNotes)}
          />
          <Label>{draft.cards.length} / 40 cards</Label>
          {draft.cards.map((c, i) => (
            <View
              key={i}
              style={[u.card, { backgroundColor: training, borderWidth: 0 }]}
            >
              <View style={u.row}>
                <Label>Card {i + 1}</Label>
                <Action
                  id="close"
                  label={"Remove card " + (i + 1)}
                  go={() =>
                    edit({
                      ...draft,
                      cards: draft.cards.filter((_, j) => i !== j),
                    })
                  }
                />
              </View>
              {(["front", "back"] as const).map((side) => (
                <View key={side}>
                  {input(
                    (side === "front" ? "Prompt " : "Answer ") + (i + 1),
                    c[side],
                    (v) =>
                      edit({
                        ...draft,
                        cards: draft.cards.map((x, j) =>
                          j === i ? { ...x, [side]: v } : x,
                        ),
                      }),
                    side === "front" ? 160 : 200,
                  )}
                </View>
              ))}
            </View>
          ))}
          <Button
            title="Add card"
            disabled={draft.cards.length >= 40}
            color={panel}
            onPress={() =>
              edit({
                ...draft,
                cards: [...draft.cards, { front: "", back: "" }],
              })
            }
          />
          <Button
            title="Save deck"
            onPress={() =>
              attempt(() => {
                if (notes.trim())
                  throw Error("Preview your pasted notes before saving.");
                deckCode(draft);
                store(
                  deck
                    ? decks.map((d, i) => (i === index ? draft : d))
                    : [...decks, draft],
                );
                if (!deck) select(decks.length);
                go("deck");
              })
            }
          />
        </>
      )}
      {page === "deck" && (
        <>
          <T color={muted}>
            {deck.cards.length} cards · {remaining} study Points available today
          </T>
          <Button
            title="Start quiz"
            icon="play"
            onPress={() =>
              attempt(() => {
                ask(quiz(deck, s, Date.now()));
                expectId(s.receipts.length + 1);
                advance(0);
                pick([]);
                go("quiz");
              })
            }
          />
          <Button
            title="Flip cards"
            icon="cards"
            color={panel}
            onPress={() => {
              advance(0);
              flip(false);
              go("flip");
            }}
          />
          <T color={muted}>
            Quiz with at least 4 distinct cards. Earn 10 Points for each new
            correct answer today. Flip cards for untimed practice.
          </T>
          <View style={u.row}>
            <Button
              title="Edit deck"
              style={{ flex: 1 }}
              color={panel}
              onPress={() => editor(deck)}
            />
            <Button
              title="Share code"
              style={{ flex: 1 }}
              color={panel}
              onPress={() => go("share")}
            />
          </View>
          {deck.cards.map((c) => (
            <View
              key={c.front}
              style={{
                gap: 4,
                borderTopWidth: 1,
                borderColor: line,
                paddingTop: 12,
              }}
            >
              <T face="title" size={19}>
                {c.front}
              </T>
              <T color={muted}>{c.back}</T>
            </View>
          ))}
          <Button
            title="Delete deck"
            color={panel}
            onPress={() => go("delete")}
          />
        </>
      )}
      {page === "delete" && (
        <>
          <T>
            Remove all {deck.cards.length} cards in {deck.name} from this
            browser? Earned Points stay with you.
          </T>
          <Button
            title="Confirm deletion"
            color={pink}
            onPress={() =>
              attempt(() => {
                store(decks.filter((_, i) => i !== index));
                select(-1);
                go("library");
              })
            }
          />
          <Button title="Cancel" color={panel} onPress={close} />
        </>
      )}
      {page === "share" && (
        <>
          <T>
            Share this code only with people who can read your notes. Paste it
            into a new deck to import.
          </T>
          <TextInput
            accessibilityLabel="Deck code"
            style={[u.field, { height: 116, padding: 12 }]}
            value={showCode}
            editable={false}
            multiline
            selectTextOnFocus
          />
          <Button
            title={copied ? "Copied" : "Copy deck code"}
            icon="link"
            onPress={() => {
              void navigator.clipboard
                ?.writeText(showCode)
                .then(() => copy(true))
                .catch(() => warn("Select and copy the code above."));
              if (!navigator.clipboard) warn("Select and copy the code above.");
            }}
          />
        </>
      )}
      {page === "flip" && (
        <>
          <Label>
            {step + 1} of {deck.cards.length} · Practice
          </Label>
          <Bounce key={step + String(back)}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Flip card"
              onPress={() => flip(!back)}
              style={[
                u.card,
                {
                  minHeight: 230,
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: back ? training : panel,
                },
              ]}
            >
              <Label color={accent}>{back ? "Answer" : "Prompt"}</Label>
              <T style={{ textAlign: "center" }} face="title" size={27}>
                {back ? card.back : card.front}
              </T>
              <T color={muted}>Tap to flip</T>
            </Pressable>
          </Bounce>
          <Button
            title={
              step + 1 === deck.cards.length ? "Finish practice" : "Next card"
            }
            icon="next"
            onPress={() => {
              if (step + 1 === deck.cards.length) close();
              else {
                advance(step + 1);
                flip(false);
              }
            }}
          />
        </>
      )}
      {page === "quiz" && (
        <>
          <Label>Question {step + 1} of 3</Label>
          <T face="title" size={26}>
            {q.front}
          </T>
          {q.choices.map((v) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={v}
              key={v}
              disabled={!!answer}
              style={[
                u.button,
                {
                  paddingVertical: 12,
                  backgroundColor:
                    answer && v === q.back ? mint : answer === v ? pink : panel,
                },
              ]}
              onPress={() => {
                const choices = [...answers, v];
                if (step === 2) {
                  const now = Date.now();
                  save((latest) =>
                    settleQuiz(latest, deck, round, choices, receipt, now),
                  );
                }
                pick(choices);
              }}
            >
              <T
                face="title"
                size={18}
                style={{ flexShrink: 1, textAlign: "center" }}
                color={
                  answer && v === q.back ? onMint : answer === v ? bg : ink
                }
              >
                {v}
              </T>
            </Pressable>
          ))}
          {answer && (
            <>
              <T color={answer === q.back ? accent : pink}>
                {answer === q.back ? "Correct" : "Answer · " + q.back}
              </T>
              {step === 2 && (
                <T face="title" size={22}>
                  {result
                    ? result.score +
                      "/3 correct · +" +
                      result.points +
                      " Points"
                    : "Quiz couldn’t be saved. Reopen it to retry."}
                </T>
              )}
              <Button
                title={step === 2 ? "Finish quiz" : "Next question"}
                onPress={() => (step === 2 ? close() : advance(step + 1))}
              />
            </>
          )}
        </>
      )}
      {!!error && (
        <T accessibilityRole="alert" color={pink}>
          {error}
        </T>
      )}
    </View>
  );
}
