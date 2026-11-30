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
    on_template_selected(chars);
  });

  template.append(nameElement, descriptionElement);
  document.getElementById("templates").appendChild(template);
}

function on_template_selected(chars) {
  sessionStorage.setItem("chars", chars)
  window.location.href = "/Sites/Canvas/canvas.html"
}

generate_templates()

function add_char() {
  const input = document.getElementById("input-character")
  const char = input.value
  if (char === "")
    return
  input.value = ""


  console.log(char)
}

document.getElementById("input-character").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    add_char()
  }
});

document.getElementById("enter-character").addEventListener("click", add_char)
