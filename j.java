class j {
    public static void majorityElement(int[] nums) 
    {
        int count=0;
        int count2=0;
        int k = 0;
        for(int i=0;i<nums.length;i++)
        {
            for(int j=0;j<nums.length;j++)
            {
                if(nums[i]!=nums[j])
                {
                    continue;
                }
                else
                count++;
                

            }
            System.out.println(count);
            if(count>count2)
            {
                count2=count;
                k=nums[i];
                // System.out.println(k);

            }
        }
        if(count2 > (k / 2))
         System.out.println("-1");
        
    }
    public static void main(String args[])
    {
        int nums[]={2,2,2,2,1,1,1};
        majorityElement(nums);

    }
}