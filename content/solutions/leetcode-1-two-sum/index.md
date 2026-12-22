---
title: "两数之和"
date: 2026-12-23T03:00:00+08:00
draft: false
platform: "LeetCode"
problem_id: "1"
difficulty: "简单"
topics: ["数组","哈希表"]
languages: ["C++", "Python"]
time_complexity: "O(N)"
space_complexity: "O(N)"
source_url: "https://leetcode.cn/problems/two-sum/"
summary: "给定整数数组 nums 和整数目标值 target，找出和为 target 的两个整数并返回下标。从 O(N²) 暴力枚举优化到哈希表 O(N)。"
---
## 题目描述

给定一个整数数组 `nums` 和一个整数目标值 `target`，请你在该数组中找出 **和为目标值 `target`** 的那 **两个** 整数，并返回它们的数组下标。

你可以假设每种输入只会对应一个答案，并且你不能使用两次相同的元素。

你可以按任意顺序返回答案。

## 示例

### 示例 1

```text
输入：nums = [2,7,11,15], target = 9
输出：[0,1]
解释：因为 nums[0] + nums[1] == 9 ，返回 [0, 1] 。
```

### 示例 2

```text
输入：nums = [3,2,4], target = 6
输出：[1,2]
```

### 示例 3

```text
输入：nums = [3,3], target = 6
输出：[0,1]
```

## 提示

- $2 \le \text{nums.length} \le 10^4$
- $-10^9 \le \text{nums}[i] \le 10^9$
- $-10^9 \le \text{target} \le 10^9$
- **只会存在一个有效答案**

## 解析

### 方法 1：利用数组暴力枚举

最容易想到的方法是枚举数组中的每一个数 `x`，寻找数组中是否存在 `target - x`。

```cpp
#include <vector>
using namespace std;

vector<int> twoSum1(vector<int>& nums, int target) {
    for (int i = 0; i < nums.size(); ++i) {
        for (int j = i + 1; j < nums.size(); ++j) {
            if (nums[i] + nums[j] == target) {
                return {i, j};
            }
        }
    }
    return {};
}
```

```python
from typing import List


def twoSum(nums: List[int], target: int) -> List[int]:
    len_of_list = len(nums)
    for i in range(len_of_list):
        for j in range(i + 1, len_of_list):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []


nums = [2, 7, 11, 15]
print(twoSum(nums, 9))  # [0, 1], 正确
```

**复杂度分析**

- 时间复杂度：$O(N^2)$，其中 $N$ 是数组中的元素数量。最坏情况下数组中任意两个数都要被匹配一次。
- 空间复杂度：$O(1)$。



### 方法 2：哈希表

方法一的时间复杂度较高，原因是寻找 `target - x` 的时间复杂度过高。

因此，我们需要一种更优秀的方法，能够快速寻找数组中是否存在目标元素。如果存在，我们需要找出它的索引。使用**哈希表**，可以将寻找 `target - x` 的时间复杂度从 $O(N)$ 降低到 $O(1)$。

这样我们创建一个哈希表，对于每一个 `x`，我们首先查询哈希表中是否存在 `target - x`，然后将 `x` 插入到哈希表中，即可保证不会让 `x` 和自己匹配。

```cpp
#include <vector>
#include <unordered_map>
using namespace std;

vector<int> twoSum2(vector<int>& nums, int target) {
    unordered_map<int, int> hashTable;

    for (int i = 0; i < nums.size(); ++i) {
        auto it = hashTable.find(target - nums[i]); // key 作为参数寻找哈希表中的元素
        if (it != hashTable.end()) {
            return {i, it->second};
        }
        hashTable[nums[i]] = i;
    }

    return {};
}
```

```python
from typing import List


def twoSum2(nums: List[int], target: int) -> List[int]:
    hashtable = dict()  # 字典

    for i, num in enumerate(nums):
        if target - num in hashtable:
            return [hashtable[target - num], i]
        hashtable[num] = i  # {key: 数组下标}，注意我们要返回的内容

    return []
```

**复杂度分析**

- 时间复杂度：$O(N)$，其中 $N$ 是数组中的元素数量。对于每一个元素 `x`，我们可以 $O(1)$ 地寻找 `target - x`。
- 空间复杂度：$O(N)$，其中 $N$ 是数组中的元素数量。主要为哈希表的开销。



