use serde::{Deserialize, Serialize};
use std::{
    collections::{HashMap, HashSet},
    error::Error,
    fs,
    path::Path,
};

#[derive(Deserialize, Serialize)]
struct Contribution {
    id: u32,
    topic: String,
    title: String,
    question: String,
    answer: String,
    date: String,
    source: String,
}
#[derive(Deserialize)]
struct Member {
    id: u32,
    name: String,
    seat: String,
    credit: Option<String>,
}
#[derive(Deserialize)]
struct Roster {
    members: Vec<Member>,
}
#[derive(Deserialize)]
struct Election {
    majority: u32,
}
#[derive(Serialize)]
struct Door<'a> {
    day: usize,
    name: &'a str,
    seat: &'a str,
    credit: Option<&'a str>,
    majority: u32,
    #[serde(flatten)]
    story: Contribution,
}

fn main() -> Result<(), Box<dyn Error>> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let public = root.join("public/mp-directory");
    let roster: Roster = serde_json::from_slice(&fs::read(public.join("members.json"))?)?;
    let members: HashMap<_, _> = roster.members.into_iter().map(|m| (m.id, m)).collect();
    let elections: HashMap<u32, Election> =
        serde_json::from_slice(&fs::read(public.join("elections.json"))?)?;
    let mut stories: Vec<Contribution> = serde_json::from_slice(&fs::read(
        root.join("src/parliament/adventCandidates.json"),
    )?)?;
    if stories.len() != 24 {
        return Err("Expected 24 calendar entries".into());
    }
    let mut ids = HashSet::new();
    for s in &stories {
        if !ids.insert(s.id) || !members.contains_key(&s.id) || !elections.contains_key(&s.id) {
            return Err(format!("Duplicate or unmatched member {}", s.id).into());
        }
        if !s
            .source
            .starts_with("https://questions-statements.parliament.uk/")
            || s.topic.trim().is_empty()
            || s.title.trim().is_empty()
            || !s.title.trim_end().ends_with('?')
            || s.question.trim().is_empty()
            || s.answer.trim().is_empty()
            || !("2026-01-01"..="2026-12-11").contains(&s.date.as_str())
        {
            return Err(format!("Invalid evidence for {}", s.id).into());
        }
    }
    // The closest election opens the collection, not a purported measure of merit.
    stories.sort_by_key(|s| (elections[&s.id].majority, s.id));
    let doors: Vec<_> = stories
        .into_iter()
        .enumerate()
        .map(|(i, story)| {
            let m = &members[&story.id];
            Door {
                day: i + 1,
                name: &m.name,
                seat: &m.seat,
                credit: m.credit.as_deref(),
                majority: elections[&m.id].majority,
                story,
            }
        })
        .collect();
    fs::write(public.join("advent.json"), serde_json::to_vec(&doors)?)?;
    println!("Built {} verified 2026 Advent doors", doors.len());
    Ok(())
}
