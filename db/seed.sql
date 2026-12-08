-- Original lessons and practice prompts with curated external metadata. No learner activity is seeded.

INSERT INTO topics (id, slug, title, description) VALUES
  ('loops-and-conditions', 'loops-and-conditions', 'Loops and conditions', 'Translate a rule into a loop, a condition, and an accumulator.'),
  ('arrays', 'arrays', 'Arrays', 'Read, update, and traverse indexed collections.'),
  ('strings', 'strings', 'Strings', 'Inspect characters, runs, and boundaries.'),
  ('frequency-counting', 'frequency-counting', 'Frequency counting', 'Store and look up counts with a HashMap.'),
  ('prefix-sums', 'prefix-sums', 'Prefix sums', 'Reuse a running total to answer range questions.'),
  ('two-pointers', 'two-pointers', 'Two pointers', 'Use two positions and an invariant to reduce repeated work.'),
  ('sliding-window', 'sliding-window', 'Sliding window', 'Reuse information across neighboring fixed-size intervals.')
ON CONFLICT DO NOTHING;

INSERT INTO lessons (id, topic_id, title, body, position) VALUES
  ('loops-and-conditions-lesson', 'loops-and-conditions', 'Make the rule executable', 'Use a tiny input before choosing a loop. For scores [4, 8, 8] and a pass mark of 8, the count changes from 0 to 0 to 1 to 2. Write the sentence “for each score, increase the count if the score meets the threshold.” Underline the words that correspond to the loop, comparison, and update. Check equality at the threshold.', 1),
  ('arrays-lesson', 'arrays', 'Track what the index means', 'An index identifies a slot. In readings [6, 4, 9], index 1 gives the value 4. Decide whether your variable represents a position or a value. To compare adjacent readings, write out which pair you inspect on the first and last iteration. One reading has no neighbor to compare.', 1),
  ('strings-lesson', 'strings', 'Find the start of a run', 'Scan the sequence AABBA. A new run starts at index 0 and wherever the current symbol differs from the previous one. Circle those positions. Decide how to handle the first symbol before looking at index minus one. A one-character sequence forms one run.', 1),
  ('frequency-counting-lesson', 'frequency-counting', 'Count before making a decision', 'Trace the labels blue, red, blue. A map records how many times each label has been seen. In Java, getOrDefault lets you read a count of zero for a new key. Decide whether your answer depends on the intermediate counts or only on the final map.', 1),
  ('prefix-sums-lesson', 'prefix-sums', 'Give the empty prefix a slot', 'For readings [3, -2, 5], write the totals before the first reading and after each reading. You get [0, 3, 1, 6]. The sum over indices 1 through 2 can be read from the difference between totals 6 and 3. Test a single-element range before generalizing.', 1),
  ('two-pointers-lesson', 'two-pointers', 'Explain each pointer move', 'When two sorted readings have a sum below a target, holding the smaller reading fixed and decreasing the larger one cannot reach that target. Identify which movement discards only impossible candidates. Trace a pair of equal values and a target outside the data range.', 1),
  ('sliding-window-lesson', 'sliding-window', 'Move a window one slot', 'For [3, 1, 6, 2] and a window of two, the first total is 4. To advance, remove the outgoing 3 and add the incoming 6. Trace the indices you read when the first window is also the last. For all-negative values, decide what should initialize the best total.', 1)
ON CONFLICT DO NOTHING;

INSERT INTO topic_prerequisites (topic_id, prerequisite_id) VALUES
  ('arrays', 'loops-and-conditions'),
  ('strings', 'loops-and-conditions'),
  ('frequency-counting', 'arrays'),
  ('prefix-sums', 'arrays'),
  ('two-pointers', 'arrays'),
  ('sliding-window', 'prefix-sums')
ON CONFLICT DO NOTHING;

INSERT INTO roadmaps (id, slug, title, description, source_url) VALUES
  ('striver-a2z', 'striver-a2z', 'Striver-aligned foundations', 'A curated companion to Striver’s A2Z sheet. Start with seven original practice labs and follow related external problems. This is a selected foundation track.', 'https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet'),
  ('leetcode-75', 'leetcode-75', 'LeetCode 75', 'Selected official problem links for the LeetCode 75 study plan.', 'https://leetcode.com/studyplan/leetcode-75/'),
  ('top-interview-150', 'top-interview-150', 'Top Interview 150', 'Selected official problem links for the Top Interview 150 study plan.', 'https://leetcode.com/studyplan/top-interview-150/'),
  ('interview-foundations', 'interview-foundations', 'Interview foundations', 'An original practice route for explaining loops, maps, and array patterns under interview conditions.', NULL)
ON CONFLICT DO NOTHING;

INSERT INTO roadmap_sections (id, roadmap_id, title, position) VALUES
  ('striver-a2z-loops-and-conditions', 'striver-a2z', 'Loops and conditions', 1),
  ('striver-a2z-arrays', 'striver-a2z', 'Arrays', 2),
  ('striver-a2z-strings', 'striver-a2z', 'Strings', 3),
  ('striver-a2z-frequency-counting', 'striver-a2z', 'Frequency counting', 4),
  ('striver-a2z-prefix-sums', 'striver-a2z', 'Prefix sums', 5),
  ('striver-a2z-two-pointers', 'striver-a2z', 'Two pointers', 6),
  ('striver-a2z-sliding-window', 'striver-a2z', 'Sliding window', 7),
  ('leetcode-75-core', 'leetcode-75', 'Selected practice', 1),
  ('top-interview-150-core', 'top-interview-150', 'Selected practice', 1),
  ('interview-foundations-core', 'interview-foundations', 'Selected practice', 1)
ON CONFLICT DO NOTHING;

INSERT INTO problems (id, slug, title, description, topic_id, difficulty, kind, estimated_minutes, starter_java, starter_python, starter_cpp) VALUES
  ('ky-checkpoint-counter', 'checkpoint-counter', 'Checkpoint Counter', 'Read N and a threshold T, followed by N integer scores separated by whitespace. Print how many scores are at least T. Bounds: 0 ≤ N ≤ 10000. Each score and T lie between -1000000 and 1000000. Example input: 4 7 followed by 2 7 10 1. Expected output: 2.', 'loops-and-conditions', 'Easy', 'original', 10, 'import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        // Read input, compute the result, and print it.
    }
}
', 'import sys


def main():
    data = sys.stdin.read().split()
    # Compute the result and print it.


if __name__ == ''__main__'':
    main()
', '#include <iostream>
using namespace std;

int main() {
    // Read input, compute the result, and print it.
    return 0;
}
'),
  ('ky-sensor-rises', 'sensor-rises', 'Sensor Rises', 'Read N followed by N integer sensor readings. Print the number of adjacent pairs in which the second reading is strictly larger than the first. Bounds: 0 ≤ N ≤ 10000 and absolute readings ≤ 1000000. For readings 4 4 8 3 5, the answer is 2.', 'arrays', 'Easy', 'original', 15, 'import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        // Read input, compute the result, and print it.
    }
}
', 'import sys


def main():
    data = sys.stdin.read().split()
    # Compute the result and print it.


if __name__ == ''__main__'':
    main()
', '#include <iostream>
using namespace std;

int main() {
    // Read input, compute the result, and print it.
    return 0;
}
'),
  ('ky-signal-runs', 'signal-runs', 'Signal Runs', 'Read a line of 1 to 10000 uppercase English letters. Print the number of contiguous runs of identical letters. For example, AABBAA contains three runs.', 'strings', 'Easy', 'original', 15, 'import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        // Read input, compute the result, and print it.
    }
}
', 'import sys


def main():
    data = sys.stdin.read().split()
    # Compute the result and print it.


if __name__ == ''__main__'':
    main()
', '#include <iostream>
using namespace std;

int main() {
    // Read input, compute the result, and print it.
    return 0;
}
'),
  ('ky-repeat-labels', 'repeat-labels', 'Repeat Labels', 'Read an integer N followed by N whitespace-separated lowercase labels. Print the number of distinct labels that occur at least twice. Labels have 1 to 20 letters and 0 ≤ N ≤ 10000. In red red blue blue blue green, two labels qualify.', 'frequency-counting', 'Easy', 'original', 20, 'import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        // Read input, compute the result, and print it.
    }
}
', 'import sys


def main():
    data = sys.stdin.read().split()
    # Compute the result and print it.


if __name__ == ''__main__'':
    main()
', '#include <iostream>
using namespace std;

int main() {
    // Read input, compute the result, and print it.
    return 0;
}
'),
  ('ky-ledger-range', 'ledger-range', 'Ledger Range', 'Read N and Q, then N signed integer amounts, then Q inclusive, zero-based ranges L R. Print a separate line with each range sum. Bounds: 1 ≤ N,Q ≤ 10000, absolute amounts ≤ 1000000, 0 ≤ L ≤ R < N. Use a 64-bit sum in Java or C++.', 'prefix-sums', 'Medium', 'original', 25, 'import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        // Read input, compute the result, and print it.
    }
}
', 'import sys


def main():
    data = sys.stdin.read().split()
    # Compute the result and print it.


if __name__ == ''__main__'':
    main()
', '#include <iostream>
using namespace std;

int main() {
    // Read input, compute the result, and print it.
    return 0;
}
'),
  ('ky-paired-parcels', 'paired-parcels', 'Paired Parcels', 'Read N and a target weight T, followed by N positive parcel weights in sorted nondecreasing order. Print YES if two different positions sum to T, otherwise print NO. Bounds: 0 ≤ N ≤ 10000 and all weights and T ≤ 1000000.', 'two-pointers', 'Easy', 'original', 20, 'import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        // Read input, compute the result, and print it.
    }
}
', 'import sys


def main():
    data = sys.stdin.read().split()
    # Compute the result and print it.


if __name__ == ''__main__'':
    main()
', '#include <iostream>
using namespace std;

int main() {
    // Read input, compute the result, and print it.
    return 0;
}
'),
  ('ky-brightest-interval', 'brightest-interval', 'Brightest Interval', 'Read N and K, followed by N signed brightness readings. Print the largest total for exactly K consecutive readings. Bounds: 1 ≤ K ≤ N ≤ 10000, absolute readings ≤ 1000000. Use a 64-bit total. For [2, -1, 5, 0] with K = 2, the answer is 5.', 'sliding-window', 'Medium', 'original', 25, 'import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        // Read input, compute the result, and print it.
    }
}
', 'import sys


def main():
    data = sys.stdin.read().split()
    # Compute the result and print it.


if __name__ == ''__main__'':
    main()
', '#include <iostream>
using namespace std;

int main() {
    // Read input, compute the result, and print it.
    return 0;
}
'),
  ('lc-169', 'majority-element', 'Majority Element', 'Open the official source for the statement and examples. Use this workspace to record your approach and confidence.', 'frequency-counting', 'Easy', 'external', 20, '', '', ''),
  ('lc-392', 'is-subsequence', 'Is Subsequence', 'Open the official source for the statement and examples. Use this workspace to record your approach and confidence.', 'two-pointers', 'Easy', 'external', 20, '', '', ''),
  ('lc-724', 'find-pivot-index', 'Find Pivot Index', 'Open the official source for the statement and examples. Use this workspace to record your approach and confidence.', 'prefix-sums', 'Easy', 'external', 20, '', '', ''),
  ('lc-643', 'maximum-average-subarray-i', 'Maximum Average Subarray I', 'Open the official source for the statement and examples. Use this workspace to record your approach and confidence.', 'sliding-window', 'Easy', 'external', 20, '', '', ''),
  ('lc-125', 'valid-palindrome', 'Valid Palindrome', 'Open the official source for the statement and examples. Use this workspace to record your approach and confidence.', 'strings', 'Easy', 'external', 20, '', '', '')
ON CONFLICT DO NOTHING;

INSERT INTO problem_sources (problem_id, name, url) VALUES
  ('lc-169', 'LeetCode', 'https://leetcode.com/problems/majority-element/'),
  ('lc-392', 'LeetCode', 'https://leetcode.com/problems/is-subsequence/'),
  ('lc-724', 'LeetCode', 'https://leetcode.com/problems/find-pivot-index/'),
  ('lc-643', 'LeetCode', 'https://leetcode.com/problems/maximum-average-subarray-i/'),
  ('lc-125', 'LeetCode', 'https://leetcode.com/problems/valid-palindrome/')
ON CONFLICT DO NOTHING;

INSERT INTO problem_tags (problem_id, tag) VALUES
  ('ky-checkpoint-counter', 'loops-and-conditions'),
  ('ky-sensor-rises', 'arrays'),
  ('ky-signal-runs', 'strings'),
  ('ky-repeat-labels', 'frequency-counting'),
  ('ky-ledger-range', 'prefix-sums'),
  ('ky-paired-parcels', 'two-pointers'),
  ('ky-brightest-interval', 'sliding-window'),
  ('lc-169', 'frequency-counting'),
  ('lc-392', 'two-pointers'),
  ('lc-724', 'prefix-sums'),
  ('lc-643', 'sliding-window'),
  ('lc-125', 'strings')
ON CONFLICT DO NOTHING;

INSERT INTO roadmap_problems (roadmap_id, section_id, problem_id, position) VALUES
  ('striver-a2z', 'striver-a2z-loops-and-conditions', 'ky-checkpoint-counter', 1),
  ('striver-a2z', 'striver-a2z-arrays', 'ky-sensor-rises', 1),
  ('striver-a2z', 'striver-a2z-strings', 'ky-signal-runs', 1),
  ('striver-a2z', 'striver-a2z-frequency-counting', 'ky-repeat-labels', 1),
  ('striver-a2z', 'striver-a2z-prefix-sums', 'ky-ledger-range', 1),
  ('striver-a2z', 'striver-a2z-two-pointers', 'ky-paired-parcels', 1),
  ('striver-a2z', 'striver-a2z-sliding-window', 'ky-brightest-interval', 1),
  ('striver-a2z', 'striver-a2z-frequency-counting', 'lc-169', 2),
  ('top-interview-150', 'top-interview-150-core', 'lc-169', 1),
  ('striver-a2z', 'striver-a2z-two-pointers', 'lc-392', 2),
  ('leetcode-75', 'leetcode-75-core', 'lc-392', 1),
  ('top-interview-150', 'top-interview-150-core', 'lc-392', 2),
  ('striver-a2z', 'striver-a2z-prefix-sums', 'lc-724', 2),
  ('leetcode-75', 'leetcode-75-core', 'lc-724', 2),
  ('striver-a2z', 'striver-a2z-sliding-window', 'lc-643', 2),
  ('leetcode-75', 'leetcode-75-core', 'lc-643', 3),
  ('striver-a2z', 'striver-a2z-strings', 'lc-125', 2),
  ('top-interview-150', 'top-interview-150-core', 'lc-125', 3),
  ('interview-foundations', 'interview-foundations-core', 'ky-checkpoint-counter', 1),
  ('interview-foundations', 'interview-foundations-core', 'ky-sensor-rises', 2),
  ('interview-foundations', 'interview-foundations-core', 'ky-signal-runs', 3),
  ('interview-foundations', 'interview-foundations-core', 'ky-repeat-labels', 4),
  ('interview-foundations', 'interview-foundations-core', 'ky-ledger-range', 5),
  ('interview-foundations', 'interview-foundations-core', 'ky-paired-parcels', 6),
  ('interview-foundations', 'interview-foundations-core', 'ky-brightest-interval', 7)
ON CONFLICT DO NOTHING;

INSERT INTO problem_test_cases (problem_id, position, stdin, expected_output, is_hidden) VALUES
  ('ky-checkpoint-counter', 0, '4 7
2 7 10 1
', '2', FALSE),
  ('ky-checkpoint-counter', 1, '0 3
', '0', TRUE),
  ('ky-checkpoint-counter', 2, '3 -1
-2 -1 0
', '2', TRUE),
  ('ky-checkpoint-counter', 3, '5 9
9 9 9 9 9
', '5', TRUE),
  ('ky-sensor-rises', 0, '5
4 4 8 3 5
', '2', FALSE),
  ('ky-sensor-rises', 1, '0
', '0', TRUE),
  ('ky-sensor-rises', 2, '1
7
', '0', TRUE),
  ('ky-sensor-rises', 3, '4
-3 -2 -1 0
', '3', TRUE),
  ('ky-signal-runs', 0, 'AABBAA
', '3', FALSE),
  ('ky-signal-runs', 1, 'Z
', '1', TRUE),
  ('ky-signal-runs', 2, 'ABABA
', '5', TRUE),
  ('ky-signal-runs', 3, 'AAAAA
', '1', TRUE),
  ('ky-repeat-labels', 0, '6
red red blue blue blue green
', '2', FALSE),
  ('ky-repeat-labels', 1, '0
', '0', TRUE),
  ('ky-repeat-labels', 2, '4
x x x x
', '1', TRUE),
  ('ky-repeat-labels', 3, '3
a b c
', '0', TRUE),
  ('ky-ledger-range', 0, '3 2
3 -2 5
1 2
0 0
', '3
3', FALSE),
  ('ky-ledger-range', 1, '1 1
-5
0 0
', '-5', TRUE),
  ('ky-ledger-range', 2, '4 2
2 2 -4 8
0 3
2 2
', '8
-4', TRUE),
  ('ky-paired-parcels', 0, '4 8
2 3 5 9
', 'YES', FALSE),
  ('ky-paired-parcels', 1, '1 4
2
', 'NO', TRUE),
  ('ky-paired-parcels', 2, '2 4
2 2
', 'YES', TRUE),
  ('ky-paired-parcels', 3, '0 1
', 'NO', TRUE),
  ('ky-brightest-interval', 0, '4 2
2 -1 5 0
', '5', FALSE),
  ('ky-brightest-interval', 1, '3 2
-8 -3 -6
', '-9', TRUE),
  ('ky-brightest-interval', 2, '3 3
1 -1 2
', '2', TRUE),
  ('ky-brightest-interval', 3, '1 1
5
', '5', TRUE)
ON CONFLICT DO NOTHING;
