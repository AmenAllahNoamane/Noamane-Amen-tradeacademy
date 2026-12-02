---
name: git-workflow
description: Workflow Git/GitHub exigé par le prof (issue → branche feature → commits réguliers → Pull Request → merge, Kanban à jour) avec git et gh. À utiliser au début et à la fin de chaque fonctionnalité.
---

# Workflow Git — TradeAcademy

Critères notés : une branche par fonctionnalité, commits réguliers et clairs, Pull Requests, Kanban (Issues), pas de commit massif la veille.

## Début d'une fonctionnalité
```bash
git switch main && git pull
git switch -c feature/<numero-issue>-<slug>      # ex. feature/12-landing-tarifs
```
Déplace l'issue dans « 🔄 En cours » sur le projet « Suivi du projet - TradeAcademy » (via `gh project item-edit` si l'ID est connu, sinon demander à l'étudiant de la déplacer).

## Pendant
- Commit à chaque étape cohérente (plusieurs commits par fonctionnalité, jamais un seul énorme).
- Messages Conventional Commits en français :
  - `feat(admin): tableau des apprenants avec filtres`
  - `fix(auth): rediriger vers /connexion sur 401`
  - `docs(api): documenter les routes contact-requests`
  - `test(front): tests AuthService`
  - `chore(docker): healthcheck mongodb`
- Vérifier avant chaque commit : `git status` ne contient ni `.env`, ni `node_modules`, ni médias réels.

## Fin d'une fonctionnalité
```bash
git push -u origin feature/12-landing-tarifs
gh pr create --base main --title "feat: landing — section tarifs" \
  --body "## Changements
- …
## Tests
- …
Closes #12"
gh pr merge --merge --delete-branch      # --merge (pas --squash) pour garder l'historique des commits
git switch main && git pull
```
`Closes #12` ferme l'issue et la passe en « ✅ Terminé ».

## Créer les issues du Kanban
```bash
gh issue create --title "Backend : auth JWT" --body "…" --assignee @me
gh project item-add <NUMERO_PROJET> --owner @me --url <URL_ISSUE>
```

## Interdits
- Jamais `git push --force` sur `main`, jamais de commit direct sur `main` (sauf docs initiales).
- Jamais de secret ni de vraie donnée client (dépôt public).
- Toujours demander confirmation avant `gh pr merge`.
