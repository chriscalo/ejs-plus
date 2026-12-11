var node_module = require('node:module');
var node_url = require('node:url');
var ejs = require('ejs');
var ejsLint = require('ejs-lint');
var caller = require('caller');
var ezFile = require('ez-file');

function _interopDefaultLegacy (e) { return e && typeof e === 'object' && 'default' in e ? e : { 'default': e }; }

var ejs__default = /*#__PURE__*/_interopDefaultLegacy(ejs);
var ejsLint__default = /*#__PURE__*/_interopDefaultLegacy(ejsLint);
var caller__default = /*#__PURE__*/_interopDefaultLegacy(caller);

function render(templatePath, data) {
  const absolutePath = ezFile.resolve(templatePath, toFilePath(caller__default["default"]()));
  const templateContent = ezFile.file(absolutePath);
  try {
    return ejs__default["default"].render(templateContent, {
      ...data,
      require: node_module.createRequire(absolutePath),
      include: createInclude(absolutePath, data)
    });
  } catch (error) {
    console.error(error);
    console.error(ejsLint__default["default"](templateContent));
  }
}

// caller() gives an ES module's location as a file: URL, not a path.
function toFilePath(location) {
  if (location.startsWith("file:")) {
    return node_url.fileURLToPath(location);
  }
  return location;
}
function createInclude(parentPath, data) {
  return function (includePath, includeData) {
    const templatePath = ezFile.resolve(includePath, parentPath);
    return render(templatePath, {
      ...data,
      ...includeData
    });
  };
}

exports.render = render;
//# sourceMappingURL=index.cjs.map
