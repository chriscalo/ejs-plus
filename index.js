import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import ejs from "ejs";
import ejsLint from "ejs-lint";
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
    console.error(ejsLint(templateContent));
  }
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
