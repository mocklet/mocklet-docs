---
title: "Edit a contract"
description: "Change endpoints, fields, types, examples and descriptions of an API contract in the form, in the code, or in both side by side."
type: guide
prerequisites: [/guides/web/contracts-create]
related: [/guides/web/contract-proposals, /concepts/contracts, /reference/contract-mocks]
---

# Edit a contract

People who may change a [contract](/concepts/contracts) edit it on its page. The form and the code show the same document:
a change in one appears in the other. While a [proposal](/guides/web/contract-proposals) is open, the agreed version cannot
be edited: change the proposal, or withdraw it.

## The form

Choose an endpoint or a model in the list on the left. The search finds endpoints, models and the fields in them.

| To | Do |
| --- | --- |
| Change a name, a description or an example | Click the text, or **Add a description…**. Leaving the input keeps the text, **Esc** does not |
| Change a type | Click the type and write it: `string`, `date-time`, `Order`, `Order[]`, `string \| null` |
| Make a field required or optional | Click the star beside its name |
| Add a field | **+ Add field** below the list, or **+** in the row of an object for a field inside it |
| Add a parameter or a response | **Add parameter**, **Add response** |
| Add an endpoint or a model | The input at the end of the list on the left |
| Delete something | **✕** in its row, or beside the name of an endpoint, model or response |

In a text with several lines, **Ctrl+Enter** (**⌘ Enter** on a Mac) keeps the text.

A row with the tag **shared** refers to something that is used in several places, and a change applies to all of them. So does
a change of a model. What the form cannot change, such as limits and patterns, is shown with **edit in code**.

## The code

**Split** shows the code beside the form, in windows that are at least 1280 pixels wide, and **Code** shows it alone. Choose
the current endpoint or the **Whole document**, and **YAML** or **JSON**.

![POST /orders in Split: the form on the left, the same endpoint as YAML on the right](/screenshots/web/contract-edit.webp)

While the code cannot be read, the form waits and says where the problem is. **Revert the code** goes back to the last state
that could be read. Comments in YAML are not stored: put what people should know into a `description`.

## Save

Nothing is sent until you save. **Undo** takes back one step, **Discard** all of them.

- **Save** creates the next version at once, when the contract needs one approval.
- **Propose changes** asks the others, when it needs more. See [Propose and approve](/guides/web/contract-proposals).

If somebody else changed the contract while you were editing, nothing is lost: Mocklet says so and offers **Move my changes
to the new state**. Parts that both of you changed are listed, so that you can check them before you save.

## Download

**Download** has the document as YAML or JSON, for a repository or a code generator. `mocklet contract export` does the same
in a script.
