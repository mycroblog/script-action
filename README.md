# mycroblog/script-action

Call the API of a [mycroblog](https://github.com/mycroblog/my) server from a GitHub Actions workflow with a few lines
of JavaScript, as [actions/github-script](https://github.com/actions/github-script) does for GitHub.

```yaml
permissions:
  id-token: write
steps:
  - id: auth
    uses: mycroblog/auth-action@v1
    with:
      server: https://my.example
      client-id: your-client-id
  - uses: mycroblog/script-action@v0.4
    env:
      TITLE: ${{ github.event.release.name }}
    with:
      server: https://my.example
      access-token: ${{ steps.auth.outputs.access-token }}
      script: |
        await my.POST("/statuses", {
          body: { text: `${process.env.TITLE} is out`, visibility: "public" },
        });
```

[mycroblog/auth-action](https://github.com/mycroblog/auth-action) gets the access token without a stored secret.

| Input | |
| --- | --- |
| `server` | The address of the server, such as `https://my.example`. |
| `access-token` | An access token of the server. |
| `script` | The body of an async function. |

| Output | |
| --- | --- |
| `result` | What the script returns, as JSON. |

## The script

| Name | |
| --- | --- |
| `my` | The client: `my.GET`, `my.POST` and so on take the path of an operation of the [API reference](https://mycroblog.dev/next/developers/client-api/). |
| `mykit` | The library it comes from, [@mycroblog/mykit](https://www.npmjs.com/package/@mycroblog/mykit), with `mykit.all` for pages, `mykit.uploadMedia`, and `mykit.ProblemError`. |
| `require` | Loads the packages and files of the workspace. |

- **Pass values from outside through `env`**, as `TITLE` above. `${{ }}` inside `script` becomes part of the code, so
  whoever writes the title of a release or an issue could run code in your job.
- A refusal of the server fails the step with the server's words, unless the script catches it.
- The client sends a request again when the server is busy or does not answer, without doing it twice. A job that you run
  again does it again: where that matters, let the script look for what it did before.

## Versions

The action has the version of the mykit it holds, which is the version of the server it is made for: `v0.4.7` holds
mykit 0.4.7. `v0.4` is its latest patch. Each release of mykit becomes a release of the action within about an hour, and
[Dependabot](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/keeping-your-actions-up-to-date-with-dependabot)
can raise the version in your workflows.

## Development

`npm run build` makes `dist/main.mjs`, which is what runs, from `src/main.mjs`; commit both. `npm test` runs the tests.
A change of the action itself is released with the next version of mykit.
