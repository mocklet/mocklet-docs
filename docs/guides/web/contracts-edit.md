---
title: "Edit a contract"
description: "Change endpoints, fields, types, examples and descriptions of an API contract in a form or in the code."
type: guide
prerequisites: [/guides/web/contracts-create]
related: [/guides/web/contract-proposals, /concepts/contracts, /reference/contract-mocks]
---

# Edit a contract

People who may change a [contract](/concepts/contracts) choose **Edit** on its page. **Form** and **Code** at the top show the
same document in two ways: a change in one appears in the other. The tags beside the name count your changes and those that would
break clients. While a [proposal](/guides/web/contract-proposals) is open, the agreed version cannot
be edited: change the proposal, or withdraw it.

## The form

Choose an endpoint or a model in the list on the left. The search finds endpoints, models and the fields in them.

| To | Do |
| --- | --- |
| Change a name, a description or an example | Click the text, or **Add a description…**. Leaving the input keeps the text, **Esc** does not |
| Change a type | Click the type and write it: `string`, `date-time`, `Order`, `Order[]`, `string \| null` |
| Make a field required or optional | Tick or clear the box in the column **Required** |
| Add a field | **+ Add field** below the list, or **+** in the row of an object for a field inside it |
| Add a parameter or a response | **Add parameter**, **Add response** |
| Add an endpoint or a model | The input at the end of the list on the left |
| Delete something | The bin icon in its row or beside the response, or **Delete endpoint** or **Delete model** beside the name |

In a text with several lines, **Ctrl+Enter** (**⌘ Enter** on a Mac) keeps the text.

A row with the tag **shared** refers to something that is used in several places, and a change applies to all of them. So does
a change of a model. What the form cannot change, such as limits and patterns, is shown with **edit in code**.

## The code

**Code** shows the document as text. Choose **This endpoint** or the **Whole document**, and **YAML** or **JSON**. Lines that you
added or removed are marked.

![An endpoint as YAML, with the old summary marked as removed and the new one as added](/screenshots/web/contract-edit.webp)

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
