fn main() {
    println!("cargo:rerun-if-changed=src/cars.json");
    let data: serde_json::Value = serde_json::from_str(include_str!("src/cars.json")).unwrap();
    let mut rows = vec![];
    for car in data.as_array().unwrap() {
        let mut row = String::from("Spec{");
        for k in [
            "mass",
            "wheelbase",
            "kw",
            "nm",
            "radius",
            "cdA",
            "idle",
            "minRatio",
            "maxRatio",
            "efficiency",
        ] {
            let value = car[k]
                .as_f64()
                .or_else(|| car["estimate"][k].as_f64())
                .unwrap();
            row.push_str(&format!("{}:{value:?},", k.to_lowercase()));
        }
        rows.push(row + "}");
    }
    std::fs::write(
        std::path::PathBuf::from(std::env::var("OUT_DIR").unwrap()).join("cars.rs"),
        format!(
            "#[allow(clippy::approx_constant)] const CARS:[Spec;2]=[{}];",
            rows.join(",")
        ),
    )
    .unwrap();
}
