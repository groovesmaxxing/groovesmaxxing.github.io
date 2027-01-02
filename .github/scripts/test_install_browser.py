"""tests for install_browser.sh with stand-in commands, nothing is installed.   python3 .github/scripts/test_install_browser.py

the stand-ins write what they were asked to do in calls.txt. slow-N / fail-N files say which try misbehaves."""
import os, re, shutil, subprocess, sys, tempfile, time, unittest

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, "install_browser.sh")
BASH = os.environ.get("TEST_BASH") or shutil.which("bash")
LIST = "http://azure.archive.ubuntu.com/ubuntu/\tpriority:1\nhttps://archive.ubuntu.com/ubuntu/\tpriority:2\n"

NPM = '''#!/usr/bin/env bash
echo "npm $*" >> calls.txt
n=$(grep -c "^npm" calls.txt)
[ -f "npm-fail-$n" ] && exit 7
mkdir -p node_modules/.bin && cp stub/playwright node_modules/.bin/playwright && chmod +x node_modules/.bin/playwright
'''
SUDO = '''#!/usr/bin/env bash
exec "$@"
'''
DPKG = '''#!/usr/bin/env bash
echo "dpkg $*" >> calls.txt
'''
PLAYWRIGHT = '''#!/usr/bin/env bash
case $1 in install-deps) k=deps;; *) k=browser;; esac
server=$(head -1 mirrors.txt 2>/dev/null | sed -E 's#https?://([^/]*)/.*#\\1#')
echo "$k $* from ${server:-none}" >> calls.txt
n=$(grep -c "^$k" calls.txt)
if [ -f "$k-slow-$n" ] || { [ -f "$k-slow-azure" ] && [ "${server#azure}" != "$server" ]; }; then
  sleep 30 & echo $! > child.pid; wait
fi
[ -f "$k-fail-$n" ] && exit 9
exit 0
'''


@unittest.skipUnless(BASH, "no bash here")
class Install(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.d = self.tmp.name
        os.makedirs(os.path.join(self.d, "stub"))
        for name, body in (("npm", NPM), ("sudo", SUDO), ("dpkg", DPKG), ("playwright", PLAYWRIGHT)):
            self.put("stub/" + name, body)
            os.chmod(os.path.join(self.d, "stub", name), 0o755)
        self.put("mirrors.txt", LIST)

    def tearDown(self):
        self.tmp.cleanup()

    def put(self, name, body=""):
        with open(os.path.join(self.d, name), "w", encoding="utf-8", newline="\n") as f:
            f.write(body)

    def get(self, name):
        with open(os.path.join(self.d, name), encoding="utf-8") as f:
            return f.read()

    def go(self):
        env = dict(os.environ, NPM_LIMITS="5 5 5", DEPS_LIMITS="2 5 5", BROWSER_LIMITS="2 5 5", PAUSE="0", APT_MIRRORS="mirrors.txt")
        t = time.time()
        r = subprocess.run([BASH, "-c", 'PATH="$PWD/stub:$PATH"; . "$0"', SCRIPT.replace("\\", "/")], cwd=self.d, env=env,
                           capture_output=True, text=True, encoding="utf-8", timeout=50)
        calls = self.get("calls.txt").splitlines() if os.path.exists(os.path.join(self.d, "calls.txt")) else []
        return r.returncode, r.stdout + r.stderr, calls, time.time() - t

    def test_a_normal_run_does_each_step_once(self):
        rc, out, calls, _ = self.go()
        self.assertEqual(rc, 0, out)
        self.assertEqual(calls, ["npm install --no-save playwright@1.56.1", "deps install-deps chromium from azure.archive.ubuntu.com",
                                 "browser install chromium from azure.archive.ubuntu.com"])
        self.assertNotIn("::warning::", out)

    def test_a_crawling_mirror_is_stopped_and_the_other_server_asked(self):
        self.put("deps-slow-azure")
        rc, out, calls, secs = self.go()
        self.assertEqual(rc, 0, out)
        self.assertEqual([c.split(" from ")[1] for c in calls if c.startswith("deps")], ["azure.archive.ubuntu.com", "archive.ubuntu.com"])
        self.assertIn("the system packages, try 1: stopped after 2 s, too slow", out)
        self.assertIn("dpkg --configure -a", calls)
        self.assertLess(secs, 25)

    def test_what_the_stopped_try_started_is_stopped_too(self):
        self.put("deps-slow-1")
        rc, out, _, _ = self.go()
        self.assertEqual(rc, 0, out)
        pid = self.get("child.pid").strip()
        alive = subprocess.run([BASH, "-c", "kill -0 " + pid], capture_output=True).returncode == 0
        self.assertFalse(alive, "the download of the stopped try is still running")

    def test_the_third_try_goes_back_to_the_first_list(self):
        self.put("deps-fail-1"); self.put("deps-fail-2")
        rc, out, calls, _ = self.go()
        self.assertEqual(rc, 0, out)
        self.assertEqual([c.split(" from ")[1] for c in calls if c.startswith("deps")],
                         ["azure.archive.ubuntu.com", "archive.ubuntu.com", "azure.archive.ubuntu.com"])
        self.assertEqual(self.get("mirrors.txt"), LIST)

    def test_no_try_working_fails_the_step_and_nothing_after_it_runs(self):
        for i in (1, 2, 3): self.put(f"deps-fail-{i}")
        rc, out, calls, _ = self.go()
        self.assertNotEqual(rc, 0)
        self.assertIn("::error::the system packages: no try worked", out)
        self.assertFalse([c for c in calls if c.startswith("browser")])

    def test_npm_and_the_browser_are_tried_again_too(self):
        self.put("npm-fail-1"); self.put("browser-slow-1")
        rc, out, calls, _ = self.go()
        self.assertEqual(rc, 0, out)
        self.assertEqual([sum(c.startswith(k) for c in calls) for k in ("npm", "deps", "browser")], [2, 1, 2])

    def test_the_amazon_mirror_is_skipped_the_same_way(self):
        self.put("mirrors.txt", LIST.replace("azure.archive", "us-east-2.ec2.archive")); self.put("deps-fail-1")
        rc, out, calls, _ = self.go()
        self.assertEqual(rc, 0, out)
        self.assertEqual([c.split(" from ")[1] for c in calls if c.startswith("deps")], ["us-east-2.ec2.archive.ubuntu.com", "archive.ubuntu.com"])

    def test_a_list_with_one_server_is_left_alone(self):
        self.put("mirrors.txt", LIST.splitlines()[0] + "\n"); self.put("deps-fail-1")
        rc, out, _, _ = self.go()
        self.assertEqual(rc, 0, out)
        self.assertEqual(self.get("mirrors.txt"), LIST.splitlines()[0] + "\n")


class Workflows(unittest.TestCase):
    """every bot has a time limit, and no workflow installs a browser on its own"""

    def test_every_job_has_a_limit(self):
        d = os.path.join(HERE, "..", "workflows")
        for f in sorted(os.listdir(d)):
            with open(os.path.join(d, f), encoding="utf-8") as h: s = h.read()
            with self.subTest(f):
                self.assertEqual(len(re.findall(r"^    timeout-minutes: \d+", s, re.M)), len(re.findall(r"^    runs-on:", s, re.M)))
                self.assertNotIn("playwright install", s)


if __name__ == "__main__":
    unittest.main()
