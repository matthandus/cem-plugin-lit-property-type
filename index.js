/**
 * Lit's built-in property types, and the manifest type each one stands for.
 *
 * These are the types Lit's default attribute converter understands. The
 * lowercase names match what the analyzer's own Lit support writes for
 * `static properties` (open-wc/custom-elements-manifest#178).
 */
const LIT_TYPES = {
  String: 'string',
  Number: 'number',
  Boolean: 'boolean',
  Array: 'array',
  Object: 'object'
};

/**
 * Fills a missing `type` from Lit's `@property({ type })` option.
 *
 * The analyzer's Lit support (`--litelement`) reads `attribute` and `reflect`
 * from a `@property()` decorator, but not `type`, so a property whose type
 * the source doesn't spell out, such as `@property({ type: Number }) duration
 * = Infinity`, reaches the manifest with none. This plugin runs after it and
 * adds the type to the member and to the attribute made from it. It never
 * replaces a type the analyzer found.
 *
 * @returns {import('@custom-elements-manifest/analyzer').Plugin}
 */
export function litPropertyTypePlugin() {
  return {
    name: 'cem-plugin-lit-property-type',
    analyzePhase({ ts, node, moduleDoc }) {
      if (ts.isClassDeclaration(node)) {
        fillTypes(ts, node, node.name?.getText(), moduleDoc);
        return;
      }

      // A mixin is a function, or a variable holding one, that returns a class.
      if (ts.isFunctionDeclaration(node) || ts.isVariableStatement(node)) {
        const name = ts.isFunctionDeclaration(node)
          ? node.name?.getText()
          : node.declarationList.declarations[0]?.name?.getText();
        const isMixin = moduleDoc?.declarations?.some(
          declaration => declaration.kind === 'mixin' && declaration.name === name
        );

        if (isMixin) {
          const classNode = findClass(ts, node);
          if (classNode) {
            fillTypes(ts, classNode, name, moduleDoc);
          }
        }
      }
    }
  };
}

export default litPropertyTypePlugin;

function fillTypes(ts, classNode, declarationName, moduleDoc) {
  const declaration = moduleDoc?.declarations?.find(item => item.name === declarationName);
  if (!declaration) {
    return;
  }

  for (const member of classNode.members ?? []) {
    const text = litType(ts, member);
    if (!text || !member.name) {
      continue;
    }

    const name = member.name.getText();
    // A member the analyzer left out, such as one marked @internal, stays out.
    const field = declaration.members?.find(item => item.kind === 'field' && !item.static && item.name === name);
    if (!field) {
      continue;
    }

    if (!field.type) {
      field.type = { text };
    }

    for (const attribute of declaration.attributes ?? []) {
      if (attribute.fieldName === name && !attribute.type) {
        attribute.type = { text };
      }
    }
  }
}

/**
 * Returns the manifest type for a member's `@property({ type })` option, if it
 * has one Lit's default converter understands.
 */
function litType(ts, member) {
  // Matched by name, exactly like the analyzer's Lit support, so an aliased
  // import (`property as prop`) is skipped by both.
  const decorator = member.modifiers?.find(
    modifier =>
      ts.isDecorator(modifier) &&
      ts.isCallExpression(modifier.expression) &&
      modifier.expression.expression.getText() === 'property'
  );
  const options = decorator?.expression.arguments.find(argument => ts.isObjectLiteralExpression(argument));
  const typeOption = options?.properties.find(
    property => ts.isPropertyAssignment(property) && property.name.getText().replace(/['"]/g, '') === 'type'
  );

  if (!typeOption || !ts.isIdentifier(typeOption.initializer)) {
    return undefined;
  }

  return Object.hasOwn(LIT_TYPES, typeOption.initializer.text) ? LIT_TYPES[typeOption.initializer.text] : undefined;
}

function findClass(ts, node) {
  let found;
  const visit = child => {
    if (found) {
      return;
    }
    if (ts.isClassDeclaration(child) || ts.isClassExpression(child)) {
      found = child;
      return;
    }
    ts.forEachChild(child, visit);
  };
  ts.forEachChild(node, visit);
  return found;
}
