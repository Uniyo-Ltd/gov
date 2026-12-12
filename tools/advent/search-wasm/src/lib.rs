use unicode_normalization::{char::is_combining_mark, UnicodeNormalization};

fn normalize(s: &str) -> String {
    s.nfkd().filter(|c| !is_combining_mark(*c)).flat_map(char::to_lowercase)
        .map(|c| if c.is_ascii_alphanumeric() { c } else { ' ' })
        .collect::<String>().split_whitespace().collect::<Vec<_>>().join(" ")
}
fn distance(a: &[u8], b: &[u8]) -> usize {
    if a.len().abs_diff(b.len()) > 2 { return 3; }
    let mut prev: Vec<usize> = (0..=b.len()).collect();
    for (i, ac) in a.iter().enumerate() {
        let mut row = vec![i + 1; b.len() + 1];
        let mut min = i + 1;
        for (j, bc) in b.iter().enumerate() {
            row[j + 1] = (row[j] + 1).min(prev[j + 1] + 1).min(prev[j] + usize::from(ac != bc));
            min = min.min(row[j + 1]);
        }
        if min > 2 { return 3; }
        prev = row;
    }
    prev[b.len()]
}
fn score(token: &str, words: &[&str]) -> usize {
    words.iter().map(|word| if *word == token { 0 } else if word.starts_with(token) { 1 } else if token.len() >= 4 { distance(token.as_bytes(), word.as_bytes()) } else { 3 }).min().unwrap_or(3)
}

#[wasm_bindgen]
pub fn rank(query: &str, index_json: &str, limit: usize) -> Result<String, JsValue> {
    let query = normalize(query);
    let tokens: Vec<_> = query.split_whitespace().collect();
    if tokens.is_empty() { return Ok("[]".into()); }
    let rows: Vec<serde_json::Value> = serde_json::from_str(index_json).map_err(|e| JsValue::from_str(&e.to_string()))?;
    let mut ranked: Vec<(usize, usize, u64)> = Vec::new();
    for (order, row) in rows.iter().enumerate() {
        let key = row["key"].as_str().unwrap_or("");
        let words: Vec<_> = key.split_whitespace().collect();
        let mut total = 0;
        for token in &tokens { let part = score(token, &words); if part > 2 { total = usize::MAX; break; } total += part; }
        if total != usize::MAX { ranked.push((total, order, row["id"].as_u64().unwrap_or(0))); }
    }
    ranked.sort_by_key(|entry| (entry.0, entry.1));
    let ids: Vec<_> = ranked.into_iter().take(limit).map(|entry| entry.2).collect();
    serde_json::to_string(&ids).map_err(|e| JsValue::from_str(&e.to_string()))
}
