use std::{fs, path::Path};

fn copy_ui(source: &Path, target: &Path) {
    fs::create_dir_all(target).expect("create installer UI directory");
    for entry in fs::read_dir(source).expect("read installer UI") {
        let entry = entry.expect("read installer UI entry");
        let destination = target.join(entry.file_name());
        if entry.file_type().expect("read UI entry type").is_dir() {
            copy_ui(&entry.path(), &destination);
        } else {
            fs::copy(entry.path(), destination).expect("copy installer UI asset");
        }
    }
}

fn main() {
    println!("cargo:rerun-if-changed=icons/icon.ico");
    println!("cargo:rerun-if-changed=ui");
    let output = Path::new("target/wd-ui");
    copy_ui(Path::new("ui"), output);
    for file in ["tokens.css", "shared-controls.css", "shared-credits.css"] {
        println!("cargo:rerun-if-changed=../src/styles/{file}");
        fs::copy(Path::new("../src/styles").join(file), output.join(file))
            .expect("copy shared installer stylesheet");
    }
    tauri_build::build()
}
