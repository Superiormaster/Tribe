const path = require("path");

module.exports = function ({ types: t }) {
  return {
    visitor: {
      Program: {
        enter(programPath, state) {
          state.imageBindings = new Map();
          state.debugWrappers = new Set();

          const filename = state.filename || "unknown";

          state.debugFile = path
            .relative(process.cwd(), filename)
            .replace(/\\/g, "/");
  
          // Only instrument our own application files.
          // Never modify node_modules or other dependencies.
          const isAppFile =
            state.debugFile.startsWith("app/") ||
            state.debugFile.startsWith("components/");
  
          // Do not instrument the diagnostic wrapper itself.
          const isDebugWrapper =
            state.debugFile === "utils/DebugImage.tsx";
  
          if (!isAppFile || isDebugWrapper) {
            state.skipImageTracing = true;
            return;
          }

          for (const node of programPath.node.body) {
            if (!t.isImportDeclaration(node)) continue;

            const source = node.source.value;

            if (
              source !== "react-native" &&
              source !== "expo-image"
            ) {
              continue;
            }

            for (const specifier of node.specifiers) {
              if (!t.isImportSpecifier(specifier)) {
                continue;
              }

              if (
                specifier.imported.name !== "Image"
              ) {
                continue;
              }

              const localName = specifier.local.name;

              const wrapper =
                source === "react-native"
                  ? "DebugRNImage"
                  : "DebugExpoImage";

              state.imageBindings.set(
                localName,
                wrapper
              );

              state.debugWrappers.add(wrapper);
            }
          }
        },

        exit(programPath, state) {
          if (state.skipImageTracing) return;

          const imports = [];

          if (
            state.debugWrappers.has("DebugRNImage")
          ) {
            imports.push(
              t.importSpecifier(
                t.identifier("DebugRNImage"),
                t.identifier("DebugRNImage")
              )
            );
          }

          if (
            state.debugWrappers.has("DebugExpoImage")
          ) {
            imports.push(
              t.importSpecifier(
                t.identifier("DebugExpoImage"),
                t.identifier("DebugExpoImage")
              )
            );
          }

          if (imports.length) {
            programPath.unshiftContainer(
              "body",
              t.importDeclaration(
                imports,
                t.stringLiteral("@/utils/DebugImage")
              )
            );
          }
        },
      },

      JSXElement(path, state) {
        if (state.skipImageTracing) return;

        const opening = path.node.openingElement;
        const closing = path.node.closingElement;

        if (!t.isJSXIdentifier(opening.name)) {
          return;
        }

        const originalName = opening.name.name;

        const wrapper =
          state.imageBindings.get(originalName);

        if (!wrapper) return;

        // Replace only the Image imported from the
        // React Native or Expo image package.
        opening.name.name = wrapper;

        if (closing && t.isJSXIdentifier(closing.name)) {
          closing.name.name = wrapper;
        }

        const hasDebugFile = opening.attributes.some(
          (attr) =>
            t.isJSXAttribute(attr) &&
            attr.name.name === "debugFile"
        );

        if (!hasDebugFile) {
          opening.attributes.push(
            t.jsxAttribute(
              t.jsxIdentifier("debugFile"),
              t.stringLiteral(state.debugFile)
            )
          );
        }

        const hasDebugLine = opening.attributes.some(
          (attr) =>
            t.isJSXAttribute(attr) &&
            attr.name.name === "debugLine"
        );

        if (!hasDebugLine) {
          opening.attributes.push(
            t.jsxAttribute(
              t.jsxIdentifier("debugLine"),
              t.jsxExpressionContainer(
                t.numericLiteral(
                  path.node.loc?.start.line || 0
                )
              )
            )
          );
        }
      },
    },
  };
};
