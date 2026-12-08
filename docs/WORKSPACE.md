# Practice workspace

Sign in and open an exercise from the problem library. Java, Python and C++ each have their own saved draft. The editor supports font and theme changes. Save with **Save draft** or **Ctrl/Cmd + S**. Notes, confidence, progress and bookmarks are scoped to the signed-in account and canonical problem. Search saved notes under **My notes**. Students can manually mark problems solved. A mastered status requires a passed original evaluation and at least one completed revision.

## Editor assets

The built-in text editor works without network access. To enable Monaco, stage an administrator-supplied, reviewed distribution that includes the AMD build. The helper checks for the package, loader and main entry and copies its license alongside its assets.

```sh
node scripts/install-monaco.mjs /absolute/path/to/monaco-editor
```

Run this before building the container or copy the staged public assets into the release. JavaScript, CSS, language support and workers load from the application's own origin. The page uses the built-in editor if local Monaco assets are unavailable. The optional Monaco distribution was unavailable for the offline verification run.

## Judge settings

Only a platform-owned exercise with reviewed public and private cases can receive verified grades. Source-platform exercises provide outbound links. The application sends submissions only to an operator-configured Judge0-compatible service. Each submission includes a language ID, base64 source and input, CPU and wall limits, memory, stack, process and file limits, one run and disabled networking. The application sanitizes displayed diagnostic output and suppresses all private case output. Every user has a database-backed limit of 20 jobs per hour. A custom test uses the learner's expected output. Only the complete reviewed evaluation affects correctness metrics.

| Variable | Meaning |
| --- | --- |
| JUDGE_BASE_URL | Trusted HTTPS origin and optional API path of the operator's isolated runner |
| JUDGE_TOKEN | Server-only service token for the X-Auth-Token header |
| JUDGE_ISOLATION_CONFIRMED | Set to true after verifying runner deployment, policies and version compatibility |

Host the runner separately from the web and database services. Configure its infrastructure to deny egress and metadata access, restrict incoming requests to the application, enforce hard resource limits and isolate learner programs from credentials, service files and other submissions. Verify that the selected Judge0 image enables synchronous requests and maps language IDs 62, 71 and 54 to the intended Java, Python and C++ compilers. Validate a known correct solution, incorrect output, compilation failure and timeout for each language on a disposable staging runner. If those checks fail, leave execution disabled.

No runner service or deployment credentials accompany this source distribution. The adapter tests exercise its response handling with simulated responses. A pending submission can survive a web-process interruption; operators can inspect pending rows before recording an unavailable status. A retry submits a separate attempt. Source files are persisted in each learner's submission history; the UI shows the most recent 20 statuses.
