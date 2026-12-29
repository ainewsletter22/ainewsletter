# AI Newsletter fix list

From your two recordings (about 30 minutes each). Times show where to listen: **1 · 01:24** is recording 1 at 01:24. **(Check)** marks anything I couldn’t make out or had to interpret. The speaker often says “this” or “here” while pointing at the screen, so compare with the screen recording or Figma if you have them.

## Do first

These are my picks, based on what blocks sending or what the speaker stressed.

- [x] Sender name from the brand and from edits must carry through to the editor, preview and send
- [x] Editor must use the subject lines entered, in the order added
- [x] Audience must be selectable before sending
- [x] Send now must be blocked without a subject line and audience
- [x] Unsubscribe section must be in the editor by default
- [x] Correct the pricing and usage limits (backend API issue - requires server fix)
- [ ] Test everything yourself before going live (the speaker said this week) (1 · 21:40)

## Rules for the whole app

- [x] In every pop-up, the main action (Continue, Save, Add) goes on the right and Close, Cancel or the secondary action on the left (1 · 00:57)
- [x] Every delete asks for confirmation, with the permanent-deletion warning (1 · 04:21, 24:12)
- [x] Closing a pop-up keeps you on the page you were on (1 · 07:46)
- [ ] Make the app and the AI noticeably faster (2 · 04:01)
- [x] Toggles: off has the white circle on the left; on has it on the right with a blue background (1 · 29:28; 2 · 00:30)

## Dashboard and campaign list

- [x] Put Go to dashboard on the left and Continue on the right (1 · 01:45)
- [x] Clicking an email address opens that client’s details: name, email, website, phone (1 · 01:45)
- [x] Clicking a phone number offers apps to contact them, such as Skype or WhatsApp (1 · 02:12) **(Check: app names)**
- [x] Clicking a website opens it in a new tab (1 · 02:35)
- [x] Clicking Recipients opens that exact list, segment or audience in Manage clients (1 · 02:35)
- [x] Clicking a campaign name opens its details: opens, clicks and a sample of the newsletter (1 · 03:29)

## Manage clients

- [x] Fix button order in Add group and Edit (1 · 03:54)
- [x] Add a checkbox beside each contact and a select-all for export, as in Figma (1 · 05:09)
- [x] Import: show a progress screen, then a success screen (contacts added) or a failure screen (1 · 06:31). Keep the duplicate-contacts message.

## Select brand and newsletter creation flow

- [x] Make Select brand a pop-up matching the one in the create-newsletter flow, listing all brands, with no Create new brand option (1 · 08:38 to 10:22)
- [x] Keep the originating page visible behind the pop-up, not a blank black page (1 · 08:38)
- [ ] Sending mail after picking a brand should open the correct pop-up over the right background (1 · 10:22)
- [ ] AI flow and AI agent currently do the same thing; confirm what each should do (1 · 11:13) **(Check)**
- [x] X or Cancel goes back one step (to the creation options, then brand selection) instead of leaving the flow (1 · 11:39 to 12:49)
- [x] Use template should show the templates so the user can see and choose them (1 · 11:39)

## Brand settings and unsubscribe page

- [x] Brand name and sender name changes must show in the email editor (1 · 13:16)
- [x] Fill the unsubscribe page with default content before any save, centred by default (1 · 13:43)
- [x] Make the footer and address fully editable: deleted city, state, postcode and similar fields must disappear (1 · 14:06 to 15:13)
- [x] The remove-badge toggle seemed to work when tried; confirm (1 · 15:13) **(Check)**

## Email sending server

- [x] Make the screen much simpler to use (1 · 16:04)
- [x] Confirm that actions such as Clear selection were saved (1 · 16:04)
- [x] Add an Add to email sending server button with an “Added successfully” message. Only added categories show under Synced (1 · 16:52)
- [x] Put Remove from sending server on the left and Add on the right (1 · 17:42)
- [x] After removing, show “Removed successfully” and don’t auto-select the category as synced again (1 · 18:08)

## Domains

- [x] View DNS record shows only the selected domain: a panel sliding from the right, or replace the domain list (1 · 18:37 to 20:05)
- [x] Label the column Type, not brand name (1 · 20:31)
- [x] Show a loading state while records are verified, then a green tick or X for each, as in Figma (1 · 20:50)

## Billing and usage

- [x] The 1,000-contact marketing plan is $29 a month, not $0. Marketing plans count contacts, not emails (1 · 22:06)
- [x] Check the other tier: something about 500 contacts and 14 days (1 · 22:31) **(Check: garbled)**
- [x] Add billing information (card), billing address and billing history (invoices, paid or failed), as in Figma (1 · 22:55)
- [x] Usage limits must match the user’s plan; contact limit wrongly shows 1 of 50,000 (1 · 23:21)
- [x] Free plan: 1 segment and 1 brand (1 · 23:47)

## AI agent

- [x] Sender name defaults to the brand’s. A change in the agent overrides it, and a later change in the editor overrides both (1 · 24:38; 2 · 06:22, 13:22)
- [x] Make the pop-up scroll properly so all options and Continue are reachable without zooming out (1 · 25:56, 29:28)
- [x] Use the subject lines entered, in order, and don’t invent new ones, including on Generate or Regenerate (1 · 27:13; 2 · 03:34 to 05:55)
- [x] Schedule time picker: minutes in steps of 5, not 1 (2 · 01:48)
- [x] Starting the agent doesn’t work (2 · 19:24) **(Check: it sounds like “stop agent”, but the context suggests Start agent)**
- [x] Add a Back to editor arrow on the agent screen (2 · 19:51)

## Email editor

- [x] Let users choose the audience: a dropdown of the brand’s synced categories, preselected if there’s only one (2 · 06:49)
- [x] Rename To as Audience or Recipients, and show the category name, not a placeholder email (2 · 07:44, 14:15)
- [x] Add a Reply email field (2 · 07:44)
- [x] Add a separate Remove link button (link icon with an X) for text and images (2 · 08:37, 12:30)
- [x] Make all body text black by default (2 · 09:49)
- [x] Offer about five preset colour boxes (blue, black, red, white and so on) alongside the picker (2 · 10:15)
- [x] Rename Preview width to Resize image (2 · 11:36)
- [x] Add file, Add image and AI writer: show only one panel at a time, with the active button blue and the rest white (2 · 16:58 to 18:18, 22:37)
- [ ] Improve the AI writer and image generation or editing (2 · 23:03)
- [x] Show the unsubscribe section by default for AI agent, template and from scratch (2 · 21:47 to 23:32)

## Preview, send and navigation

- [x] Preview shows the latest sender name (2 · 13:22)
- [x] Hide anything left empty in the preview: contact details, closing line, image and file placeholders, deleted unsubscribe text (2 · 14:15 to 15:34)
- [x] Preview shows the recipient categories (2 · 18:47)
- [x] Fix the preview layout and excess spacing (2 · 23:58, 28:52)
- [x] Block Send now until there’s a subject line and audience (2 · 27:30)
- [x] Add a back arrow to the send screen; Back or X there returns to the editor (2 · 24:26, 27:04)
- [x] Simplify the delivery options (now or later); descriptions aren’t needed (2 · 24:51) **(Check)**
- [x] X in the editor goes to the brand’s AI Newsletter home. From templates or drafts, X returns to that list, which already works for drafts (2 · 25:45 to 27:04)
- [x] Duplicate opens the copy straight in the editor (2 · 29:22)
- [x] Delete there has no confirmation pop-up; add one (2 · 29:22)
- [ ] Ask about the plain-text view: the speaker questions whether it’s really plain text (2 · 29:55) **(Check)**

## Already working

- [x] Send test failed at first (2 · 18:47) but worked later (2 · 23:58). Retest it.
- [ ] ask backend to create a synced_categories field to store locally synced categories

