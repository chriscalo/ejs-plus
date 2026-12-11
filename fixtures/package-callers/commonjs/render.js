const { render } = require("ejs-plus");

process.stdout.write(render("../../greeting.ejs", { name: "World" }));
