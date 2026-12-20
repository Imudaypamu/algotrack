// https://codeforces.com/contest/1850/problem/D
// Sort, then find the longest run where neighbours differ by at most k.
#include <bits/stdc++.h>
using namespace std;

int main() {
    int t; cin >> t;
    while (t--) {
        int n, k; cin >> n >> k;
        vector<int> a(n);
        for (auto &x : a) cin >> x;
        sort(a.begin(), a.end());
        int best = 1, run = 1;
        for (int i = 1; i < n; i++) { run = (a[i] - a[i - 1] <= k) ? run + 1 : 1; best = max(best, run); }
        cout << n - best << "\n";
    }
}
