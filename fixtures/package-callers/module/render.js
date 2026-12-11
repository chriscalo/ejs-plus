import { render } from "ejs-plus";

process.stdout.write(render("../../greeting.ejs", { name: "World" }));
