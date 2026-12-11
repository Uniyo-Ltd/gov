use std::{cell::RefCell, collections::{HashMap, HashSet}};
use unicode_normalization::{char::is_combining_mark, UnicodeNormalization};
use wasm_bindgen::prelude::*;

#[derive(Default)]
struct Index {
    ids: Vec<u32>,
    words: Vec<String>,
    members: Vec<Vec<usize>>,
    prefixes: HashMap<String, Vec<usize>>,
    bigrams: HashMap<String, Vec<usize>>,
}
thread_local! { static INDEX: RefCell<Index> = RefCell::new(Index::default()); }

fn normalize(s: &str) -> String {
    s.nfkd().filter(|c| !is_combining_mark(*c)).flat_map(char::to_lowercase)
        .map(|c| if c.is_ascii_alphanumeric() { c } else { ' ' })
        .collect::<String>().split_whitespace().collect::<Vec<_>>().join(" ")
}
fn add(map: &mut HashMap<String, Vec<usize>>, key: String, id: usize) {
    map.entry(key).or_default().push(id);
}
fn build_index(text: &str) -> Result<Index, JsValue> {
    let mut index = Index::default();
    let mut word_ids = HashMap::<String, usize>::new();
    for line in text.lines() {
        let (id, key) = line.split_once('\t').ok_or_else(|| JsValue::from_str("Invalid MP index row"))?;
        index.ids.push(id.parse().map_err(|_| JsValue::from_str("Invalid MP ID"))?);
        let member_id = index.ids.len() - 1;
        for word in key.split_whitespace() {
            let word_id = if let Some(found) = word_ids.get(word) { *found } else {
                let found = index.words.len();
                index.words.push(word.to_owned()); index.members.push(Vec::new()); word_ids.insert(word.to_owned(), found);
                for n in 1..=word.len() { add(&mut index.prefixes, word[..n].to_owned(), found); }
                for n in 0..word.len().saturating_sub(1) { add(&mut index.bigrams, word[n..n + 2].to_owned(), found); }
                found
            };
            let postings = &mut index.members[word_id];
            if postings.last() != Some(&member_id) { postings.push(member_id); }
        }
    }
    Ok(index)
}
fn distance(a: &[u8], b: &[u8]) -> usize {
    if a.len().abs_diff(b.len()) > 2 { return 3; }
    let mut previous: Vec<usize> = (0..=b.len()).collect();
    let mut current = vec![0; b.len() + 1];
    for (i, ac) in a.iter().enumerate() {
        current[0] = i + 1;
        let mut min = i + 1;
        for (j, bc) in b.iter().enumerate() {
            current[j + 1] = (current[j] + 1).min(previous[j + 1] + 1).min(previous[j] + if ac == bc { 0 } else { 1 });
            min = min.min(current[j + 1]);
        }
        if min > 2 { return 3; }
        std::mem::swap(&mut previous, &mut current);
    }
    previous[b.len()]
}
fn token_members(index: &Index, token: &str) -> Vec<(usize, usize)> {
    let mut candidates = HashSet::new();
    if let Some(words) = index.prefixes.get(token) { candidates.extend(words.iter().copied()); }
    if token.len() < 6 { candidates.extend(0..index.words.len()); }
    else {
        for n in 0..token.len() - 1 {
            if let Some(words) = index.bigrams.get(&token[n..n + 2]) { candidates.extend(words.iter().copied()); }
        }
    }
    let mut scores = HashMap::<usize, usize>::new();
    for word_id in candidates {
        let word = &index.words[word_id];
        let score = if word == token { 0 } else if word.starts_with(token) { 1 } else { distance(token.as_bytes(), word.as_bytes()) };
        if score > 2 { continue; }
        for member_id in &index.members[word_id] {
            scores.entry(*member_id).and_modify(|old| *old = (*old).min(score)).or_insert(score);
        }
    }
    let mut values: Vec<_> = scores.into_iter().collect();
    values.sort_unstable_by_key(|entry| entry.0);
    values
}

#[wasm_bindgen]
pub fn set_index(text: &str) -> Result<(), JsValue> {
    let index = build_index(text)?;
    INDEX.with(|current| *current.borrow_mut() = index);
    Ok(())
}
#[wasm_bindgen]
pub fn rank(query: &str, limit: usize) -> Result<String, JsValue> {
    let tokens = normalize(query);
    let tokens: Vec<_> = tokens.split_whitespace().collect();
    if tokens.is_empty() || limit == 0 { return Ok("[]".into()); }
    INDEX.with(|index| {
        let index = index.borrow();
        let mut ranked: Vec<(usize, usize)> = Vec::new();
        for (member_id, score) in token_members(&index, tokens[0]) { ranked.push((score, member_id)); }
        for token in tokens.iter().skip(1) {
            let scores: HashMap<_, _> = token_members(&index, token).into_iter().collect();
            ranked.retain_mut(|entry| if let Some(score) = scores.get(&entry.1) { entry.0 += *score; true } else { false });
        }
        ranked.sort_unstable_by_key(|entry| (entry.0, entry.1));
        let ids = ranked.into_iter().take(limit).map(|entry| index.ids[entry.1].to_string()).collect::<Vec<_>>().join(",");
        Ok(format!("[{ids}]"))
    })
}
