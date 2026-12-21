import { API } from "/api.js";

const select_project = document.getElementById("select-project");
const download_button = document.getElementById("download-button");


async function load_projects()
{
    const projects = await API.projectList();
    select_project.replaceChildren();

    if (projects.lenght == 0)
    {
        select_project.add(new Option("Brak projektów!", ""))
        alert("Jeszcze nie stworzyłxś żadnych projektów. Utwórz projekt i pobierz go potem.")
        return;
    } 

    select_project.add(new Option("Wybierz projekt...", ""));
    for (const project of projects)
    {
        select_project.add(new Option(project.name, String(project.id)));
    }
    select_project.disabled = false;

}

load_projects();