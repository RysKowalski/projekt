import { API } from "/api.js";

function generate_templates() {
  const templates = get_templates()

  for (const [name, data] of Object.entries(templates)) {
    console.log(name, data.chars, data.description);
    generate_template(name, data.description, data.chars)
  }
}

function get_templates() {
  const ascii = {
    description: "Litery bez polskich znaków", chars: [
      ...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
    ]
  };

  const small_ascii = {
    description: "Małe Litery bez polskich znaków", chars: [
      ...'abcdefghijklmnopqrstuvwxyz'
    ]
  };
  return { "ASCII": ascii, "małe ASCII": small_ascii }
}

function generate_template(name, description, chars) {
  const template = document.createElement("div");
  template.className = "template";

  const nameElement = document.createElement("div");
  nameElement.className = "name";
  nameElement.textContent = name;

  const descriptionElement = document.createElement("div");
  descriptionElement.className = "description";
  descriptionElement.textContent = description;

  template.addEventListener("click", () => {
    select(chars);
  });

  template.append(nameElement, descriptionElement);
  document.getElementById("templates").appendChild(template);
}

async function select(chars) {

  const id = (await API.createProject("nazwa")).id

  const object = Object.fromEntries(
    Array.from(chars, char => [char, []])
  );

  await API.updateBitmaps(id, object)

  window.location.href = "/"
}


function select_chars() {
  const input = document.getElementById("input-characters")
  select(input.value)
}

generate_templates()

document.getElementById("input-characters").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    select_chars()
  }
});

document.getElementById("enter-characters").addEventListener("click", select_chars)
