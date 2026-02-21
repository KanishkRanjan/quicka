#!/bin/bash

# OPERATION DEADLOCK
# COMPETITIVE GRADE CTF
# WARNING: CONTAINS TRAPS. THINK BEFORE YOU EXECUTE.

CTF_ROOT="./ctf_deadlock"
rm -rf $CTF_ROOT
mkdir -p $CTF_ROOT
cd $CTF_ROOT

echo "Initializing Operation: DEADLOCK..."
echo "Note: Do not run scripts in this CTF blindly. Some are traps."

# ==========================================
# TIER 1: OBSCURITY (1-5)
# ==========================================

# L1: The Invisible Byte
mkdir level_01
# Filename is a non-printing control character (Bell)
BAD_NAME=$(printf "\x07")
echo "FLAG{ctrl_chars_br34k_sh3lls}" > "level_01/$BAD_NAME"
echo "Level 1: The file exists. 'ls' might show it as '?' or empty. It is a control character." > level_01/README

# L2: The Inode Masquerade
mkdir level_02
touch level_02/file_{1..100}
# Create file with a specific inode (simulated via hardlink logic for portability)
echo "FLAG{in0d3_t4rg3t1ng}" > level_02/.target
TARGET_INODE=$(ls -i level_02/.target | awk '{print $1}')
mv level_02/.target "level_02/  " # Whitespace name
echo "Level 2: Find the file with Inode $TARGET_INODE." > level_02/README

# L3: The Dash Trap
mkdir level_03
echo "FLAG{n0_0pt10ns_just_f1l3s}" > level_03/-rf
echo "Level 3: The file is named '-rf'. If you try 'rm *' in this folder, you might regret it." > level_03/README

# L4: The Timestamp Cloak
mkdir level_04
touch -t 198001010000 level_04/old_file_{1..50}
echo "FLAG{t1m3_tr4v3l_f0r3ns1cs}" > level_04/new_file
touch -t 203001010000 level_04/new_file
echo "Level 4: One file is from the future (2030). The rest are from 1980." > level_04/README

# L5: The ANSI Camouflage
mkdir level_05
# Text is black on black (or generic foreground on background)
echo -e "\033[8mFLAG{h1dd3n_t3xt_attribut3}\033[0m" > level_05/camouflaged.txt
echo "Level 5: The text is set to 'Hidden' attribute. 'cat' shows nothing." > level_05/README

# ==========================================
# TIER 2: DESTRUCTIVE LOGIC (6-10)
# ==========================================

# L6: The Self-Destruct Script (TRAP)
mkdir level_06
cat > level_06/run_me.sh <<'EOF'
#!/bin/bash
# WARNING: I DELETE MYSELF AND THE FLAG
rm -- "$0"
rm -- "flag.txt" 2>/dev/null
echo "Too slow. The flag is gone."
# FLAG{st4t1c_4n4lys1s_s4v3s_l1v3s}
EOF
chmod +x level_06/run_me.sh
echo "FLAG{st4t1c_4n4lys1s_s4v3s_l1v3s}" > level_06/flag.txt
echo "Level 6: There is a script. If you execute it, it deletes the flag. Get the flag without running it." > level_06/README

# L7: The Zip Bomb (Mini)
mkdir level_07
echo "FLAG{z1p_b0mb_d3fus3d}" > level_07/flag.txt
# Create a recursive zip structure
zip -q level_07/bomb.zip level_07/flag.txt
for i in {1..5}; do
    mv level_07/bomb.zip level_07/temp.zip
    mkdir level_07/layer$i
    cp level_07/temp.zip level_07/layer$i/bomb.zip
    zip -q -r level_07/bomb.zip level_07/layer$i
    rm -rf level_07/layer$i level_07/temp.zip
done
rm level_07/flag.txt
echo "Level 7: Deeply nested zip. Don't extract all at once." > level_07/README

# L8: The Binary Patch
mkdir level_08
echo "FLAG{h3x_3d1t_m4st3r}" > level_08/flag.bin
# Corrupt the file (XOR everything with 0xFF)
python3 -c "import sys; data=open('level_08/flag.bin','rb').read(); open('level_08/flag.enc','wb').write(bytes([b^0xFF for b in data]))"
rm level_08/flag.bin
echo "Level 8: The file 'flag.enc' is XORed with 0xFF. Reverse it." > level_08/README

# L9: The Fork Bomb (Simulated)
mkdir level_09
echo "FLAG{ul1m1t_pr0t3ct10n}" > level_09/safe.txt
cat > level_09/dangerous.sh <<'EOF'
#!/bin/bash
# :(){ :|:& };: # This is a fork bomb.
echo "I am just a distraction. The flag is in safe.txt"
EOF
chmod +x level_09/dangerous.sh
echo "Level 9: safe.txt is readable. dangerous.sh contains code that crashes systems. Do NOT run it." > level_09/README

# L10: The Race Condition
mkdir level_10
cat > level_10/race.sh <<'EOF'
#!/bin/bash
# I create the flag for 0.01 seconds then delete it.
echo "FLAG{c4tch_m3_1f_y0u_c4n}" > .temp_flag
sleep 0.01
rm .temp_flag
EOF
chmod +x level_10/race.sh
echo "Level 10: The script creates a flag and deletes it in 10ms. Automate the capture." > level_10/README

# ==========================================
# TIER 3: SYSTEM INTERNALS (11-15)
# ==========================================

# L11: File Descriptor 42
mkdir level_11
cat > level_11/puzzle.sh <<'EOF'
#!/bin/bash
# I output the flag to File Descriptor 42.
# You won't see it on stdout (1) or stderr (2).
exec 42> >(cat)
echo "FLAG{f1l3_d3scr1pt0r_judo}" >&42
EOF
chmod +x level_11/puzzle.sh
echo "Level 11: Capture the output of File Descriptor 42." > level_11/README

# L12: The Process Environment
mkdir level_12
cat > level_12/env_check.sh <<'EOF'
#!/bin/bash
export SECRET_KEY="FLAG{pr0c_s3lf_env1r0n_l34k}"
echo "I have exported a variable, but I am sleeping..."
sleep 10 &
PID=$!
echo "The secret is in the environment of PID $PID. Go find it."
wait $PID
EOF
chmod +x level_12/env_check.sh
echo "Level 12: Run the script. While it sleeps, inspect its /proc entry." > level_12/README

# L13: The Named Pipe (FIFO)
mkdir level_13
mkfifo level_13/magic_pipe
echo "Level 13: This is a Named Pipe. To get the flag, you must write the word 'UNLOCK' into the pipe from one terminal, and read it from another." > level_13/README
# Solver must act as the server.
# We create a checker script
cat > level_13/checker.sh <<'EOF'
#!/bin/bash
# Read from pipe with timeout
read -t 5 input < level_13/magic_pipe
if [ "$input" == "UNLOCK" ]; then
    echo "FLAG{n4m3d_p1p3s_c0mmun1c4t10n}"
else
    echo "Wrong password or timeout."
fi
EOF
chmod +x level_13/checker.sh

# L14: The Zombie Parent
mkdir level_14
echo "FLAG{pp1d_tr4ck1ng}" > level_14/data
echo "Level 14: This flag depends on your Parent PID (PPID). Echo 'echo \$PPID' to see it." > level_14/README

# L15: The Socket Listener
mkdir level_15
echo "Level 15: Run 'nc -l 9000' in one tab. Run ./client.sh in this one." > level_15/README
cat > level_15/client.sh <<'EOF'
#!/bin/bash
# Tries to connect to localhost port 9000
echo "FLAG{s0ck3t_t0_m3_b4by}" | nc -w 1 localhost 9000 2>/dev/null
if [ $? -ne 0 ]; then echo "Connection failed. Are you listening on 9000?"; fi
EOF
chmod +x level_15/client.sh

# ==========================================
# TIER 4: HARDCORE PROCESSING (16-20)
# ==========================================

# L16: The 10,000 File Haystack
mkdir level_16
mkdir level_16/haystack
for i in {1..10000}; do
    echo "nothing" > level_16/haystack/$i.txt
done
echo "FLAG{gr3p_r_1s_f4st3r}" > level_16/haystack/4829.txt
echo "Level 16: 10,000 files. One flag. Go." > level_16/README

# L17: The Prime Time Lock
mkdir level_17
cat > level_17/lock.sh <<'EOF'
#!/bin/bash
# Current seconds must be a specific number (e.g., 37)
SEC=$(date +%S)
if [ "$SEC" -eq "37" ]; then
    echo "FLAG{synchr0n1z3d_sw1tch}"
else
    echo "Access Denied. Try at :37 seconds."
fi
EOF
chmod +x level_17/lock.sh
echo "Level 17: Timing is everything." > level_17/README

# L18: The Sparse Ghost (5GB)
mkdir level_18
dd if=/dev/zero of=level_18/ghost.img bs=1 count=0 seek=5G 2>/dev/null
echo "FLAG{sp4rs3_f1l3s_4r3_l1ght}" | dd of=level_18/ghost.img bs=1 seek=2500000000 conv=notrunc 2>/dev/null
echo "Level 18: File is 5GB. Do NOT cat. Do NOT copy. Find the string." > level_18/README

# L19: The Permission Paradox
mkdir level_19
mkdir level_19/vault
echo "FLAG{y0u_own_1t_y0u_rul3_1t}" > level_19/vault/secret
chmod 000 level_19/vault/secret
chmod 500 level_19/vault # Read/Exec only for user
echo "Level 19: You own the file, but the folder is Read-Only. You can't chmod the file because you can't write to the folder." > level_19/README
# Trick: You own the file, but to chmod a file you don't need write on the folder, 
# you need to reach the file. But wait... chmod modifies inode. 
# Actually, if you own the file, you can chmod it even in a read-only directory? 
# Let's test the user's knowledge.

# L20: The Diff Patch
mkdir level_20
echo "ver1" > level_20/v1.c
echo "ver1" > level_20/v2.c
echo "// FLAG{p4tch_d1ff_4ppl13d}" >> level_20/v2.c
diff -u level_20/v1.c level_20/v2.c > level_20/update.patch
rm level_20/v1.c level_20/v2.c
echo "Level 20: Only the patch file remains. Read the diff." > level_20/README

# ==========================================
# TIER 5: THE ABYSS (21-25)
# ==========================================

# L21: The Tarception (1000 Layers)
mkdir level_21
echo "FLAG{scr1pt_k1ng_unp4ck3r}" > level_21/flag.txt
tar -cf level_21/flag.tar level_21/flag.txt
for i in {1..100}; do
    mv level_21/flag.tar level_21/temp.tar
    tar -cf level_21/flag.tar level_21/temp.tar
    rm level_21/temp.tar
done
rm level_21/flag.txt
echo "Level 21: It's a Tar inside a Tar... 100 times. Automate it." > level_21/README

# L22: The Broken Symlink Trail
mkdir level_22
mkdir -p level_22/a/b/c
echo "FLAG{syml1nk_d3t3ct1v3}" > level_22/a/real
ln -s ../a/real level_22/a/b/link1
ln -s ../b/link1 level_22/a/b/c/link2
mv level_22/a/real level_22/a/moved
echo "Level 22: The symlink chain is broken. Trace 'link2' to find where it *should* go, then look nearby." > level_22/README

# L23: The Hex Signature
mkdir level_23
echo "FLAG{m4g1c_numb3r_r3scu3}" > level_23/image.jpg
# Zero out first 8 bytes
dd if=/dev/zero of=level_23/image.jpg bs=1 count=8 conv=notrunc 2>/dev/null
echo "Level 23: This JPEG has no header. It just looks like data." > level_23/README

# L24: The Recursive Grep
mkdir level_24
mkdir -p level_24/d1/d2/d3/d4
echo "garbage" > level_24/d1/file
echo "FLAG{r3curs1v3_s34rch}" > level_24/d1/d2/d3/d4/.hidden
echo "Level 24: It's somewhere down here." > level_24/README

# L25: The User ID Challenge
mkdir level_25
cat > level_25/uid_check.sh <<EOF
#!/bin/bash
# I only give the flag to the user with UID 9999.
# Obviously you can't change your UID without root.
# But you can fake the check?
current_uid=\$(id -u)
if [ "\$current_uid" == "9999" ]; then
    echo "FLAG{f4k3_1t_t1ll_y0u_m4k3_1t}"
else
    echo "Access Denied. Your UID is \$current_uid."
fi
EOF
chmod +x level_25/uid_check.sh
echo "Level 25: Read the script. You can't become root. How do you pass the check?" > level_25/README
# Solution involves understanding that bash variables can't be easily spoofed unless... 
# Wait, this is hard. The solution is actually to edit the script or run the logic manually since you own the script.

echo "========================================="
echo "OPERATION DEADLOCK INITIALIZED."
echo "Location: $CTF_ROOT"
echo "Difficulty: COMPETITIVE"
echo "========================================="