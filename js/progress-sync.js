/**
 * Progress Sync
 * Keeps the progress in this browser and in the signed-in account the same, so
 * it follows a learner between devices and two people can share one computer.
 */

const ProgressSync = {
    ownerKey: 'calcnav_owner',       // account the progress in this browser belongs to
    syncedKey: 'calcnav_synced_at',  // version of the account copy last seen here
    userId: null,
    timer: null,

    // How far along a copy is, to choose between two that both changed
    score(state) {
        if (!state?.progress) return -1;
        const topics = Object.values(state.progress);
        return (state.totalScore || 0)
            + topics.reduce((sum, t) => sum + (t.completion || 0) + 10 * (t.lessonsCompleted?.length || 0), 0);
    },

    // Decide which copy to keep
    choose(local, remote, owner, userId, lastSynced) {
        const localIsTheirs = !owner || owner === userId;
        if (!localIsTheirs) return remote ? remote.state : null;
        if (!remote) return local;
        // Nothing changed elsewhere since the last sync, so this browser is newest
        if (owner === userId && remote.savedAt === lastSynced) return local;
        return this.score(local) > this.score(remote.state) ? local : remote.state;
    },

    async start(user) {
        this.userId = null;
        if (!user) return;

        let remote;
        try {
            const doc = await db.collection('users').doc(user.uid).get();
            remote = doc.exists ? doc.data().appState : null;
        } catch (error) {
            // Offline or refused: carry on with the copy in this browser
            console.error('Could not load saved progress:', error);
            return;
        }

        const owner = localStorage.getItem(this.ownerKey);
        let state = this.choose(
            CalcNav.getUser(), remote, owner, user.uid, localStorage.getItem(this.syncedKey)
        );
        if (!state) {
            state = JSON.parse(JSON.stringify(CalcNav.defaultUser));
        }
        state.name = user.displayName || state.name || 'Navigator';
        if (owner && owner !== user.uid && !remote) state.name = user.displayName || 'Navigator';

        localStorage.setItem(this.ownerKey, user.uid);
        CalcNav.saveUser(state);
        CalcNav.trackPageVisit();
        CalcNav.trackDailyStreak();
        this.userId = user.uid;
        window.dispatchEvent(new CustomEvent('calcnav:progress'));
        await this.push();
    },

    // Wait for a pause in changes before writing
    schedule() {
        if (!this.userId) return;
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.push(), 800);
    },

    async push() {
        clearTimeout(this.timer);
        const userId = this.userId;
        if (!userId) return;
        const savedAt = new Date().toISOString();
        try {
            await db.collection('users').doc(userId).set(
                { appState: { savedAt, state: CalcNav.getUser() } },
                { merge: true }
            );
            localStorage.setItem(this.syncedKey, savedAt);
        } catch (error) {
            console.error('Could not save progress to the account:', error);
        }
    }
};

window.addEventListener('calcnav:auth', (e) => ProgressSync.start(e.detail));
window.addEventListener('calcnav:saved', () => ProgressSync.schedule());
