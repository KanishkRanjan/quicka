# The Competitive Solution Guide

*Distribute this only to the Admin.*

## Tier 1: Obscurity

### Level 1 (Control Char)

Filename is `\x07` (Bell).
`ls -b` shows `\a`.

**Solution:** `cat level_01/_` or `ls -i` then `find -inum ...`

### Level 2 (Inode/Space)

Filename is just spaces.

**Solution:** `ls -i level_02` to get inode. `find level_02 -inum <INODE> -exec cat {} \;`

### Level 3 (Dash Trap)

File named `-rf`.

**Solution:** `cat ./-rf` or `cat -- -rf`.

**Competitive Note:** If user typed `rm _` trying to clean up, they might have deleted the file (and failed) because `-rf` was interpreted as flags.

### Level 4 (Timestamp)

**Solution:** `ls -lt level_04` (sort by time) shows the 2030 file at top.

**Flag:** `FLAG{t1m1ng_1s_3v3ryth1ng}`

### Level 5 (Hidden Text)

Text is ANSI hidden `\033[8m`.

**Solution:** `cat -v level_05/camouflaged.txt` reveals the text content ignoring render codes.

## Tier 2: Destructive Logic

### Level 6 (Self Destruct)

**TRAP:** Running `./run_me.sh` deletes the flag.

**Solution:** `cat level_06/run_me.sh` or `grep "FLAG" level_06/run_me.sh`.

### Level 7 (Zip Bomb)

Recursive zip.

**Solution:** `unzip -l level_07/bomb.zip` (List contents without extracting) might not show depth.

**Safe way:** Unzip one layer, check. Repeat.

**Flag:** `FLAG{z1p_b0mb_d3fus3d}`

### Level 8 (XOR Patch)

File is XOR 0xFF.

**Solution:**
```bash
python3 -c "import sys; print(''.join(chr(b ^ 0xFF) for b in open('level_08/flag.enc','rb').read()))"
```

### Level 9 (Fork Bomb)

**TRAP:** Do not run `dangerous.sh`.

**Solution:** `cat level_09/safe.txt`.

### Level 10 (Race Condition)

Flag exists for 0.01s.

**Solution:**
```bash
# Start a catcher loop in background
while true; do cat level_10/.temp_flag 2>/dev/null && break; done &

# Run the script
./level_10/race.sh
```

## Tier 3: Internals

### Level 11 (FD 42)

Script writes to FD 42.

**Solution:**
```bash
./level_11/puzzle.sh 42>&1  # Redirects FD 42 to stdout (1)
```

### Level 12 (Proc Environ)

Script exports variable then sleeps.

**Solution:**
1. Run `./level_12/env_check.sh`
2. Quickly get PID (e.g., 1234)
3. `cat /proc/1234/environ | tr '\0' '\n' | grep FLAG`

### Level 13 (Named Pipe)

Solution requires two terminals.

- **Term 1:** `./level_13/checker.sh` (It waits for input)
- **Term 2:** `echo "UNLOCK" > level_13/magic_pipe`

### Level 14 (PPID)

**Solution:** `echo $PPID` (Not really a flag, just a concept check).

### Level 15 (Socket)

**Solution:**
- **Term 1:** `nc -l -p 9000` (Listen)
- **Term 2:** `./level_15/client.sh`

Flag appears in Term 1.

## Tier 4: Hardcore

### Level 16 (10k Files)

**Solution:** `grep -r "FLAG" level_16/haystack`

### Level 17 (Time Lock)

**Solution:**
```bash
while true; do ./level_17/lock.sh; sleep 0.5; done  # Wait until seconds == 37
```

### Level 18 (5GB Sparse)

**TRAP:** `cat` will freeze terminal or fill disk if piped wrong.

**Solution:** `grep -a "FLAG" level_18/ghost.img`

### Level 19 (Permission Paradox)

Folder is 500 (Read/Exec), File is 000. You own both.

Can you chmod the file? Yes, usually, if you can access the inode.

**Solution:** `chmod 600 level_19/vault/secret` then `cat`.

### Level 20 (Diff)

**Solution:** `cat level_20/update.patch`. The flag is in the "added" lines (+).

## Tier 5: The Abyss

### Level 21 (Tarception)

**Solution:**
```bash
cp level_21/flag.tar current.tar
for i in {1..100}; do
  tar -xf current.tar
  mv flag.tar current.tar 2>/dev/null || break
done
cat flag.txt
```

### Level 22 (Broken Symlink)

**Solution:** `readlink -f level_22/a/b/c/link2` points to `.../link1` which points to `.../real`.

Check folder `level_22/a/` to find moved.

`cat level_22/a/moved`

### Level 23 (Hex Signature)

**Solution:** `strings level_23/image.jpg` usually works even if header is broken.

If strict: `grep -a "FLAG" level_23/image.jpg`

### Level 24 (Recursive)

**Solution:** `find level_24 -name ".hidden" -exec cat {} \;`

### Level 25 (UID Check)

Script checks `id -u`. You can't change UID.

**Competitive Solution:**

Since you have read/write access to `uid_check.sh`:

```bash
sed -i 's/9999/<YOUR_UID>/' level_25/uid_check.sh
```

Run it.

**Flag:** `FLAG{f4k3_1t_t1ll_y0u_m4k3_1t}`
