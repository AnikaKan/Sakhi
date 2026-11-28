// Coordinator tools outside the fixed groups:
//  - NewSessionScreen: start a session with ANY Didis (from any group), pick them, check the topic, go.
//  - DidiScreen: a Didi's page where the coordinator can also RECORD things: a mark per topic, a problem
//    she mentioned, her weekly challenge (give one / how did it go), and a short note.
// All data stays on this phone. Problems are saved as a TYPE only; notes refuse phone, account or ID numbers.
import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Check } from "lucide-react";
import { ScreenShell } from "../components/ScreenShell";
import { useApp } from "../state/AppState";
import { BUSINESS_WORDS } from "../coaching/playbook";
import { notesOf } from "../coaching/model";
import { CHALLENGES, challengeWording } from "../progress/challenges";
import { MAX_NOTE } from "../progress/engine";
import { NOTE_CATEGORIES, type NoteCategory } from "../progress/types";
import type { Concept } from "../assessment/types";
import {
  PROBLEM_TYPES,
  PROBLEMS_BY_ID,
  TOPIC_ORDER,
  commonBusiness,
  groupOf,
  newCustomSession,
  checkSessionName,
  SESSION_NAME_MAX,
  openSessionOf,
  problemsOf,
  suggestTopic,
  type ProblemId,
} from "./model";
import {
  addProblem,
  loadDidiData,
  markOf,
  setMark,
  type TopicMark,
} from "./didiData";
import { NAME_MAX, addMember, checkName, nextLearnerId } from "./members";
import { createProfile, markOnboarded } from "../progress/engine";
import { LANGS, type Lang } from "../i18n/strings";
import type { Business } from "../lib/calc";
import { SectionTitle, useGroups, useSessions, useT } from "./screens";
import { topicOf, useApprovedLessons, useTopicTitle } from "../lessons/useLessons";
import type { SessionTopic } from "./model";

const STATUS_TEXT = {
  followUp: "text-clay",
  needsPractice: "text-[#8A5A00]",
  doingWell: "text-leaf",
} as const;

const chip = (on: boolean) =>
  `flex min-h-[48px] items-center gap-2 rounded-full px-4 text-base font-bold ${on ? "bg-brand text-white" : "bg-white text-ink ring-1 ring-line"}`;

// ── New session with any Didis ───────────────────────────────────────

export function NewSessionScreen() {
  const t = useT();
  const { lang, learners, progressOf, now } = useApp();
  const navigate = useNavigate();
  const { sessions, save } = useSessions();
  const groups = useGroups();
  const [picked, setPicked] = useState<string[]>([]);
  const [topic, setTopic] = useState<SessionTopic | null>(null);
  const [sessionName, setSessionName] = useState("");
  const nameCheck = checkSessionName(sessionName);
  const approved = useApprovedLessons();
  const topicTitle = useTopicTitle();
  const name = (id: string) =>
    learners.find((l) => l.learnerId === id)?.alias[lang] ?? id;
  const suggested = suggestTopic((c) =>
    picked.some(
      (id) =>
        progressOf(id)?.concepts[c].needsPractice ||
        progressOf(id)?.concepts[c].level === "notStarted",
    ),
  );
  const chosenTopic = topic ?? suggested;
  const toggle = (id: string) =>
    setPicked(
      picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id],
    );
  const start = () => {
    const business = commonBusiness(
      picked.map((id) => learners.find((l) => l.learnerId === id)!.business),
    );
    const s = newCustomSession({
      sessions,
      learnerIds: picked,
      business,
      topic: chosenTopic,
      now: now(),
      ...(nameCheck.ok && nameCheck.name ? { name: nameCheck.name } : {}),
    });
    save([...sessions, s]);
    navigate(`/session/${s.groupId}`);
  };
  return (
    <ScreenShell
      back="/home"
      wide
      title={t("lite.own.new")}
      footer={
        <button
          data-testid="own-start"
          disabled={!picked.length || !nameCheck.ok}
          onClick={start}
          className="min-h-[56px] w-full rounded-full bg-brand px-5 text-lg font-bold text-white disabled:bg-disabled disabled:text-disabled-ink"
        >
          {picked.length
            ? t("lite.own.start", { n: picked.length })
            : t("lite.own.pickFirst")}
        </button>
      }
    >
      <div data-testid="own-new" className="space-y-5">
        <div className="max-w-xl">
          <label htmlFor="own-name" className="text-base font-bold">
            🏷️ {t("lite.own.nameLabel")}
          </label>
          <input
            id="own-name"
            data-testid="own-name"
            value={sessionName}
            maxLength={SESSION_NAME_MAX + 10}
            onChange={(e) => setSessionName(e.target.value)}
            placeholder={t("lite.own.namePlaceholder")}
            lang={lang}
            className="mt-1 min-h-[52px] w-full rounded-xl bg-white px-4 text-lg ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand"
          />
          {nameCheck.ok ? (
            <p className="mt-1 text-sm text-muted">{t("lite.own.nameHint")}</p>
          ) : (
            <p className="mt-1 text-sm font-semibold text-clay" role="status" data-testid="own-name-error">
              {t(nameCheck.reason === "long" ? "lite.own.nameLong" : "lite.own.namePrivate", { max: SESSION_NAME_MAX })}
            </p>
          )}
        </div>
        <p className="text-lg">{t("lite.own.sub")}</p>
        <div className="grid gap-5 md:grid-cols-3">
          {groups.map((g) => (
            <div key={g.id}>
              <div className="mb-1.5 text-base font-bold text-muted">
                {BUSINESS_WORDS[lang][g.business].emoji}{" "}
                {t(`lite.group.${g.id}`)}
              </div>
              <div className="flex flex-wrap gap-2">
                {g.learnerIds.map((id) => (
                  <button
                    key={id}
                    data-testid={`own-pick-${id}`}
                    aria-pressed={picked.includes(id)}
                    onClick={() => toggle(id)}
                    className={chip(picked.includes(id))}
                  >
                    {picked.includes(id) && <Check size={18} aria-hidden />}
                    {name(id)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <button
          data-testid="own-add-didi"
          onClick={() => navigate("/add-didi")}
          className="min-h-[48px] rounded-full bg-white px-4 text-base font-bold text-brand ring-1 ring-brand/40"
        >
          ➕ {t("lite.add.title")}
        </button>
        {picked.length > 0 && (
          <div
            className="rounded-2xl bg-white p-4 ring-1 ring-line"
            data-testid="own-topic"
            data-topic={chosenTopic}
          >
            <div className="text-sm font-bold text-muted">
              {topic ? t("lite.topicThisWeek") : t("lite.own.suggested")}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {TOPIC_ORDER.map((c) => (
                <button
                  key={c}
                  data-testid={`own-topic-${c}`}
                  aria-pressed={c === chosenTopic}
                  onClick={() => setTopic(c)}
                  className={`min-h-[44px] rounded-full px-3 text-sm font-semibold ${c === chosenTopic ? "bg-brand text-white" : "bg-paper ring-1 ring-line"}`}
                >
                  {t(`lite.topic.${c}`)}
                </button>
              ))}
              {approved.map((l) => (
                <button
                  key={l.id}
                  data-testid={`own-topic-${topicOf(l)}`}
                  aria-pressed={topicOf(l) === chosenTopic}
                  onClick={() => setTopic(topicOf(l))}
                  className={`min-h-[44px] rounded-full px-3 text-sm font-semibold ${topicOf(l) === chosenTopic ? "bg-brand text-white" : "bg-marigold-soft ring-1 ring-line"}`}
                >
                  {topicTitle(topicOf(l))}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </ScreenShell>
  );
}

// ── A Didi's page (view + record) ────────────────────────────────────

export function DidiScreen() {
  const t = useT();
  const { id = "" } = useParams();
  const {
    lang,
    learners,
    store,
    now,
    coachSummaryOf,
    progressOf,
    coachCheckIn,
    agreeChallenge,
    addNote,
  } = useApp();
  const navigate = useNavigate();
  const { sessions } = useSessions();
  const [data, setData] = useState(() => loadDidiData(store));
  const [addingProblem, setAddingProblem] = useState(false);
  const [choosingChallenge, setChoosingChallenge] = useState(false);
  const [cats, setCats] = useState<NoteCategory[]>([]);
  const [text, setText] = useState("");
  const [noteMsg, setNoteMsg] = useState<"saved" | "personal" | null>(null);
  const p = learners.find((l) => l.learnerId === id);
  const groups = useGroups();
  const g = groupOf(id, groups);
  const notes = useMemo(() => (p ? notesOf(p) : []), [p]);
  if (!p || !g) return <ScreenShell back="/home">{null}</ScreenShell>;
  const s = coachSummaryOf(id)!;
  const v = progressOf(id)!;
  const problems = problemsOf(sessions, id, data.problems);
  // Her current challenge (just given or due for a check), else the last one she was asked about.
  const ch = v.activeChallenge ?? s.challenge.last;
  const open = openSessionOf(sessions, g.id, "one", id);

  const mark = (topic: Concept, m: TopicMark) =>
    setData(
      setMark(
        store,
        id,
        topic,
        markOf(data, id, topic) === m ? null : m,
        now(),
      ),
    );
  const saveNote = () => {
    try {
      addNote(id, { categories: cats, text: text.trim() || undefined });
      setCats([]);
      setText("");
      setNoteMsg("saved");
    } catch {
      setNoteMsg("personal"); // the engine refuses phone, account or ID numbers in notes
    }
  };

  return (
    <ScreenShell back="/home" title={p.alias[lang]} wide>
      <div data-testid="didi-screen" data-learner={id}>
        <div className="flex items-center gap-2">
          <span
            className={`stamp text-lg ${STATUS_TEXT[s.status]}`}
            data-testid="didi-status"
          >
            {t(`lite.status.${s.status}`)}
          </span>
        </div>
        <p className="mt-1 text-base text-muted">
          {t("lite.didi.group")}: {t(`lite.group.${g.id}`)} ·{" "}
          {BUSINESS_WORDS[lang][p.business].stall}
        </p>
        <p className="mt-2 text-sm text-muted">✏️ {t("lite.edit.hint")}</p>

        <div className="md:grid md:grid-cols-2 md:gap-8">
          <div>
            {/* Topics: what the app measured + the coordinator's own mark */}
            <SectionTitle>{t("lite.didi.topics")}</SectionTitle>
            <ul
              className="divide-y divide-line rounded-2xl bg-white ring-1 ring-line"
              data-testid="didi-topics"
            >
              {TOPIC_ORDER.map((c) => {
                const m = markOf(data, id, c);
                return (
                  <li
                    key={c}
                    className="px-4 py-2.5"
                    data-testid={`topic-row-${c}`}
                    data-mark={m ?? ""}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-semibold">
                        {t(`lite.topic.${c}`)}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold ${v.concepts[c].needsPractice ? "bg-marigold-soft text-[#7A4A0E]" : "bg-paper text-muted"}`}
                        title={t("lite.edit.appSays")}
                      >
                        {t(`lite.topicLevel.${v.concepts[c].level}`)}
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-2 gap-2">
                      <button
                        data-testid={`mark-${c}-understood`}
                        aria-pressed={m === "understood"}
                        onClick={() => mark(c, "understood")}
                        className={`min-h-[44px] rounded-xl px-2 text-sm font-bold leading-tight ${m === "understood" ? "bg-leaf text-white" : "bg-paper ring-1 ring-line"}`}
                      >
                        👍 {t("lite.edit.understood")}
                      </button>
                      <button
                        data-testid={`mark-${c}-practice`}
                        aria-pressed={m === "practice"}
                        onClick={() => mark(c, "practice")}
                        className={`min-h-[44px] rounded-xl px-2 text-sm font-bold leading-tight ${m === "practice" ? "bg-marigold text-ink" : "bg-paper ring-1 ring-line"}`}
                      >
                        🔁 {t("lite.edit.practice")}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-1 text-sm text-muted">
              {t("lite.edit.marksNote")}
            </p>
          </div>
          <div>
            {/* Problems she raised */}
            <SectionTitle>{t("lite.didi.problems")}</SectionTitle>
            {problems.length ? (
              <ul className="space-y-1.5" data-testid="didi-problems">
                {problems.map((x, i) => (
                  <li
                    key={i}
                    className="rounded-xl bg-white px-3 py-2 text-base ring-1 ring-line"
                  >
                    {x.problemId
                      ? `${PROBLEMS_BY_ID[x.problemId].emoji} ${t(`lite.p.${x.problemId}`)}`
                      : `❓ ${t("lite.pb.other")}`}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-base text-muted">
                {t("lite.didi.noProblems")}
              </p>
            )}
            {addingProblem ? (
              <div className="mt-2 grid gap-2" data-testid="add-problem-list">
                {[...PROBLEM_TYPES.map((x) => x.id), null].map(
                  (pid: ProblemId | null) => (
                    <button
                      key={pid ?? "other"}
                      data-testid={`add-problem-${pid ?? "other"}`}
                      onClick={() => {
                        setData(addProblem(store, id, pid, now()));
                        setAddingProblem(false);
                      }}
                      className="min-h-[52px] rounded-2xl bg-white px-4 text-left text-base font-semibold ring-1 ring-line"
                    >
                      {pid
                        ? `${PROBLEMS_BY_ID[pid].emoji} ${t(`lite.p.${pid}`)}`
                        : `❓ ${t("lite.pb.other")}`}
                    </button>
                  ),
                )}
              </div>
            ) : (
              <button
                data-testid="add-problem"
                onClick={() => setAddingProblem(true)}
                className="mt-2 min-h-[48px] rounded-full bg-white px-4 text-base font-bold text-brand ring-1 ring-brand/40"
              >
                ➕ {t("lite.edit.addProblem")}
              </button>
            )}

            {/* Weekly challenge */}
            <SectionTitle>{t("lite.didi.challenge")}</SectionTitle>
            {ch ? (
              <div
                className="rounded-2xl bg-white p-3 ring-1 ring-line"
                data-testid="didi-challenge"
                data-status={ch.status}
              >
                <p className="text-base leading-relaxed" lang={lang}>
                  {challengeWording(ch.challengeId, lang, p.business)}
                </p>
                {ch.status === "assigned" ? (
                  <>
                    <p className="mt-2 text-sm font-bold">
                      {t("lite.edit.howWent")}
                    </p>
                    <div className="mt-1 grid grid-cols-3 gap-2">
                      {(["done", "partly", "notYet"] as const).map((x) => (
                        <button
                          key={x}
                          data-testid={`didi-ci-${x}`}
                          onClick={() => coachCheckIn(id, ch.recordId, x, [])}
                          className="min-h-[52px] rounded-2xl bg-paper px-2 text-base font-bold ring-1 ring-line"
                        >
                          {x === "done" ? "✅" : x === "partly" ? "🌗" : "⏳"}{" "}
                          {t(`lite.ci.${x}`)}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="mt-1 text-sm font-semibold text-muted">
                    {ch.status === "done"
                      ? `✅ ${t("lite.ci.done")}`
                      : ch.status === "partly"
                        ? `🌗 ${t("lite.ci.partly")}`
                        : `⏳ ${t("lite.ci.notYet")}`}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-base text-muted">
                {t("lite.didi.noChallenge")}
              </p>
            )}
            {(!ch || ch.status !== "assigned") &&
              (choosingChallenge ? (
                <div
                  className="mt-2 grid gap-2"
                  data-testid="give-challenge-list"
                >
                  {CHALLENGES.filter((c) => c.status === "approved").map(
                    (c) => (
                      <button
                        key={c.id}
                        data-testid={`give-${c.id}`}
                        onClick={() => {
                          agreeChallenge(
                            id,
                            c.id,
                            ch && ch.status !== "assigned"
                              ? ch.recordId
                              : undefined,
                          );
                          setChoosingChallenge(false);
                        }}
                        lang={lang}
                        className="min-h-[52px] rounded-2xl bg-white px-4 py-2 text-left text-base ring-1 ring-line"
                      >
                        🚩 {challengeWording(c.id, lang, p.business)}
                      </button>
                    ),
                  )}
                </div>
              ) : (
                <button
                  data-testid="give-challenge"
                  onClick={() => setChoosingChallenge(true)}
                  className="mt-2 min-h-[48px] rounded-full bg-white px-4 text-base font-bold text-brand ring-1 ring-brand/40"
                >
                  🚩 {t("lite.edit.giveChallenge")}
                </button>
              ))}

            {/* Notes */}
            <SectionTitle>{t("lite.edit.notes")}</SectionTitle>
            <div
              className="rounded-2xl bg-white p-3 ring-1 ring-line"
              data-testid="note-form"
            >
              <div className="flex flex-wrap gap-2">
                {NOTE_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    data-testid={`note-cat-${c}`}
                    aria-pressed={cats.includes(c)}
                    onClick={() => {
                      setCats(
                        cats.includes(c)
                          ? cats.filter((x) => x !== c)
                          : [...cats, c],
                      );
                      setNoteMsg(null);
                    }}
                    className={`min-h-[44px] rounded-full px-3 text-sm font-semibold ${cats.includes(c) ? "bg-brand text-white" : "bg-paper ring-1 ring-line"}`}
                  >
                    {t(`lite.note.${c}`)}
                  </button>
                ))}
              </div>
              <label
                className="mt-3 block text-sm font-bold"
                htmlFor="note-text"
              >
                {t("lite.edit.noteText")}
              </label>
              <textarea
                id="note-text"
                data-testid="note-text"
                value={text}
                maxLength={MAX_NOTE}
                onChange={(e) => {
                  setText(e.target.value);
                  setNoteMsg(null);
                }}
                rows={2}
                lang={lang}
                className="mt-1 w-full rounded-xl bg-paper px-3 py-2 text-base ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted">
                  {text.length}/{MAX_NOTE} · {t("lite.edit.noPrivate")}
                </span>
                <button
                  data-testid="note-save"
                  disabled={!cats.length && !text.trim()}
                  onClick={saveNote}
                  className="min-h-[48px] shrink-0 rounded-full bg-brand px-5 text-base font-bold text-white disabled:bg-disabled disabled:text-disabled-ink"
                >
                  {t("lite.edit.saveNote")}
                </button>
              </div>
              {noteMsg && (
                <p
                  className={`mt-2 text-sm font-semibold ${noteMsg === "saved" ? "text-leaf" : "text-clay"}`}
                  data-testid="note-msg"
                  data-kind={noteMsg}
                  role="status"
                >
                  {noteMsg === "saved"
                    ? `✓ ${t("lite.edit.noteSaved")}`
                    : t("lite.edit.notePersonal")}
                </p>
              )}
            </div>
            {notes.length > 0 && (
              <ul className="mt-2 space-y-1.5" data-testid="didi-notes">
                {notes.map((n, i) => (
                  <li
                    key={i}
                    className="rounded-xl bg-white px-3 py-2 text-base ring-1 ring-line"
                  >
                    <span className="text-sm text-muted">
                      {new Date(n.at).toLocaleDateString(
                        lang === "en" ? "en-IN" : `${lang}-IN`,
                        { day: "numeric", month: "short" },
                      )}{" "}
                      ·{" "}
                    </span>
                    {n.categories.map((c) => t(`lite.note.${c}`)).join(", ")}
                    {n.text && <span className="block">“{n.text}”</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <button
          data-testid="didi-one"
          onClick={() => navigate(`/session/${g.id}/one/${id}`)}
          className="mt-6 flex min-h-[56px] w-full items-center justify-center rounded-full bg-brand px-5 text-lg font-bold text-white md:mx-auto md:max-w-md"
        >
          {open ? t("lite.didi.continueOne") : t("lite.didi.one")}
        </button>
      </div>
    </ScreenShell>
  );
}

// ── Add a Didi ───────────────────────────────────────────────────────

export function AddDidiScreen() {
  const t = useT();
  const { groupId } = useParams();
  const { lang, learners, repo, store, now } = useApp();
  const navigate = useNavigate();
  const groups = useGroups();
  const [name, setName] = useState("");
  const [group, setGroup] = useState<string>(
    groupId && groups.some((g) => g.id === groupId) ? groupId : groups[0].id,
  );
  const [didiLang, setDidiLang] = useState<Lang>(lang);
  const [business, setBusiness] = useState<Business>(
    groups.find((g) => g.id === group)!.business,
  );
  const [error, setError] = useState<string | null>(null);
  const save = () => {
    const c = checkName(name);
    if (!c.ok) return setError(c.reason);
    const learnerId = nextLearnerId(learners);
    const alias = Object.fromEntries(
      LANGS.map((l) => [l.code, c.name]),
    ) as Record<Lang, string>;
    repo.save(
      markOnboarded(
        createProfile({
          learnerId,
          alias,
          language: didiLang,
          business,
          now: now(),
          isDemo: false,
        }),
      ),
    );
    addMember(store, { learnerId, groupId: group });
    navigate(`/didi/${learnerId}`, { replace: true });
  };
  return (
    <ScreenShell
      back="/home"
      title={t("lite.add.title")}
      footer={
        <button
          data-testid="add-save"
          disabled={!name.trim()}
          onClick={save}
          className="min-h-[56px] w-full rounded-full bg-brand px-5 text-lg font-bold text-white disabled:bg-disabled disabled:text-disabled-ink"
        >
          ✓ {t("lite.add.save")}
        </button>
      }
    >
      <div data-testid="add-didi" className="space-y-5">
        <div>
          <label htmlFor="add-name" className="text-base font-bold">
            {t("lite.add.name")}
          </label>
          <input
            id="add-name"
            data-testid="add-name"
            value={name}
            maxLength={NAME_MAX}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            autoComplete="off"
            className="mt-1 min-h-[52px] w-full rounded-xl bg-white px-4 text-xl font-semibold ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand"
          />
          <p className="mt-1 text-sm text-muted">🔒 {t("lite.add.nameHint")}</p>
          {error && (
            <p
              className="mt-1 text-sm font-semibold text-clay"
              role="status"
              data-testid="add-error"
              data-reason={error}
            >
              {t(`lite.add.err.${error}`)}
            </p>
          )}
        </div>
        <div>
          <div className="mb-1.5 text-base font-bold">
            {t("lite.didi.group")}
          </div>
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <button
                key={g.id}
                data-testid={`add-group-${g.id}`}
                aria-pressed={group === g.id}
                onClick={() => {
                  setGroup(g.id);
                  setBusiness(g.business);
                }}
                className={chip(group === g.id)}
              >
                {group === g.id && <Check size={18} aria-hidden />}
                {t(`lite.group.${g.id}`)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1.5 text-base font-bold">
            {t("lite.add.language")}
          </div>
          <div className="flex flex-wrap gap-2">
            {LANGS.map((l) => (
              <button
                key={l.code}
                data-testid={`add-lang-${l.code}`}
                aria-pressed={didiLang === l.code}
                onClick={() => setDidiLang(l.code)}
                lang={l.bcp47}
                className={chip(didiLang === l.code)}
              >
                {l.native}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1.5 text-base font-bold">
            {t("lite.add.business")}
          </div>
          <div className="flex flex-wrap gap-2">
            {(["vegetable", "tea", "grocery"] as const).map((b) => (
              <button
                key={b}
                data-testid={`add-biz-${b}`}
                aria-pressed={business === b}
                onClick={() => setBusiness(b)}
                className={chip(business === b)}
              >
                {BUSINESS_WORDS[lang][b].emoji} {BUSINESS_WORDS[lang][b].stall}
              </button>
            ))}
          </div>
        </div>
      </div>
    </ScreenShell>
  );
}
