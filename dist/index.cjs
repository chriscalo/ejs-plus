var module$1 = require('module');
var ejs = require('ejs');
var ejsLint = require('ejs-lint');
var caller = require('caller');
var ezFile = require('ez-file');

function _interopDefaultLegacy (e) { return e && typeof e === 'object' && 'default' in e ? e : { 'default': e }; }

var ejs__default = /*#__PURE__*/_interopDefaultLegacy(ejs);
var ejsLint__default = /*#__PURE__*/_interopDefaultLegacy(ejsLint);
var caller__default = /*#__PURE__*/_interopDefaultLegacy(caller);

function render(templatePath, data) {
  const absolutePath = ezFile.resolve(templatePath, caller__default["default"]());
  const templateContent = ezFile.file(absolutePath);
  try {
    return ejs__default["default"].render(templateContent, {
      ...data,
      require: module$1.createRequireFromPath(absolutePath),
      include: createInclude(absolutePath, data)
    });
  } catch (error) {
    console.error(error);
    console.error(ejsLint__default["default"](templateContent));
  }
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
