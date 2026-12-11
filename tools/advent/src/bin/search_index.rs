use serde::Deserialize;
use std::{error::Error, fs, path::Path};
use unicode_normalization::{char::is_combining_mark, UnicodeNormalization};

#[derive(Deserialize)]
struct Roster { members: Vec<Member> }
#[derive(Deserialize)]
struct Member { id: u32, name: String, seat: String }
struct Entry { id: u32, key: String }
fn normalize(text: &str) -> String {
    text.nfkd().filter(|c| !is_combining_mark(*c)).flat_map(char::to_lowercase)
        .map(|c| if c.is_ascii_alphanumeric() { c } else { ' ' })
        .collect::<String>().split_whitespace().collect::<Vec<_>>().join(" ")
}
fn main() -> Result<(), Box<dyn Error>> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let public = root.join("public/mp-directory");
    let roster: Roster = serde_json::from_slice(&fs::read(public.join("members.json"))?)?;
    let entries: Vec<_> = roster.members.into_iter().map(|m| {
        let key = normalize(&format!("{} {}", m.name, m.seat));
        Entry { id: m.id, key }
    }).collect();
    if entries.len() != 650 { return Err(format!("Expected 650 MPs, found {}", entries.len()).into()); }
    let index = entries.iter().map(|m| format!("{}\t{}", m.id, m.key)).collect::<Vec<_>>().join("\n");
    fs::write(public.join("search-index.tsv"), index)?;
    println!("Built normalized search index for {} MPs", entries.len());
    Ok(())
}
