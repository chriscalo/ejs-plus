import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ejs from "ejs";
import caller from "caller";
import { file, resolve } from "ez-file";


export function render(templatePath, data) {
  const absolutePath = resolve(templatePath, toFilePath(caller()));
  const templateContent = file(absolutePath);

  try {
    return ejs.render(templateContent, {
      ...data,
      require: createRequire(absolutePath),
      include: createInclude(absolutePath, data),
    });
  } catch (error) {
    console.error(error);
    const lintError = lintTemplate(templateContent, absolutePath);
    if (lintError) {
      console.error(lintError);
    }
  }
}

// Checks JavaScript syntax inside an EJS template using EJS's own tokenizer
// and V8's parser (via node:vm), preserving line numbers and columns so syntax
// errors point directly to the offending line in the template file.
function lintTemplate(templateContent, filename) {
  const tokens = new ejs.Template(templateContent).parseTemplateText();
  let mode = 0;
  const js = tokens
    .map((token) => {
      switch (token) {
        case "<%":
        case "<%_":
          mode = 1;
          return padWhitespace(token);
        case "<%=":
        case "<%-":
          mode = 2;
          return `;${" ".repeat(token.length - 1)}`;
        case "%>":
        case "-%>":
        case "_%>": {
          const out = mode === 2
            ? `;${" ".repeat(token.length - 1)}`
            : padWhitespace(token);
          mode = 0;
          return out;
        }
        default:
          return mode ? token : padWhitespace(token);
      }
    })
    .join("");

  try {
    new vm.Script(js, { filename });
    return undefined;
  } catch (error) {
    if (
      error instanceof SyntaxError &&
      error.message === "Illegal return statement"
    ) {
      try {
        new vm.Script(`(function () {\n${js}\n})`, {
          filename,
          lineOffset: -1,
        });
        return undefined;
      } catch (wrappedError) {
        return wrappedError;
      }
    }
    return error;
  }
}

function padWhitespace(text) {
  return text.replace(/[^\n]/g, " ");
}

// caller() gives an ES module's location as a file: URL, not a path.
function toFilePath(location) {
  if (location.startsWith("file:")) {
    return fileURLToPath(location);
  }
  return location;
}

function createInclude(parentPath, data) {
  return function (includePath, includeData) {
    const templatePath = resolve(includePath, parentPath);
    
    return render(templatePath, {
      ...data,
      ...includeData,
    });
  };
}
