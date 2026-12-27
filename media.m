#import <AppKit/AppKit.h>
#import <ImageIO/ImageIO.h>

// Reads one image on stdin. Writes its type, a newline and an oriented JPEG.
// With the artwork argument, transparent images are written as PNG and the type describes the output.
int main(int argc, char **argv) {
 @autoreleasepool {
    NSData *input = [[NSFileHandle fileHandleWithStandardInput] readDataToEndOfFile];
    NSFileHandle *out = [NSFileHandle fileHandleWithStandardOutput];
    CGImageSourceRef src = CGImageSourceCreateWithData((__bridge CFDataRef)input,NULL);
    if (!src || !CGImageSourceGetCount(src)) return 1;
    NSString *type = (__bridge NSString *)CGImageSourceGetType(src);
    NSDictionary *types = @{@"public.jpeg":@"jpg", @"public.png":@"png", @"public.heic":@"heic", @"public.heif":@"heif", @"org.webmproject.webp":@"webp", @"public.avif":@"avif"};
    NSString *ext = types[type];
    if (!ext) return 1;
    NSDictionary *props = CFBridgingRelease(CGImageSourceCopyPropertiesAtIndex(src,0,NULL));
    double pixels = [props[(id)kCGImagePropertyPixelWidth] doubleValue]*[props[(id)kCGImagePropertyPixelHeight] doubleValue];
    if (pixels < 1 || pixels > 100000000) return 1;
    NSDictionary *opts = @{(id)kCGImageSourceCreateThumbnailFromImageAlways:@YES,
        (id)kCGImageSourceCreateThumbnailWithTransform:@YES,(id)kCGImageSourceThumbnailMaxPixelSize:@2560};
    CGImageRef image = CGImageSourceCreateThumbnailAtIndex(src,0,(__bridge CFDictionaryRef)opts);
    if (!image || CGImageSourceGetStatusAtIndex(src,0)!=kCGImageStatusComplete) return 1;
    BOOL artwork = argc > 1 && strcmp(argv[1],"artwork") == 0;
    CGImageAlphaInfo alpha = CGImageGetAlphaInfo(image);
    BOOL clear = artwork && alpha != kCGImageAlphaNone && alpha != kCGImageAlphaNoneSkipFirst && alpha != kCGImageAlphaNoneSkipLast;
    if (artwork) ext = clear ? @"png" : @"jpg";
    NSMutableData *jpeg = [NSMutableData data];
    CGImageDestinationRef dest = CGImageDestinationCreateWithData((__bridge CFMutableDataRef)jpeg,clear ? CFSTR("public.png") : CFSTR("public.jpeg"),1,NULL);
    CGImageDestinationAddImage(dest,image,(__bridge CFDictionaryRef)@{(id)kCGImageDestinationLossyCompressionQuality:@0.89});
    if (!CGImageDestinationFinalize(dest)) return 1;
    [out writeData:[[ext stringByAppendingString:@"\n"] dataUsingEncoding:NSUTF8StringEncoding]];
    [out writeData:jpeg];
    return 0;
 }
}
