import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  FlatList,
  ImageBackground,
  Dimensions,
  ActivityIndicator,
  Alert,
  PermissionsAndroid,
  Platform,
  Linking,
} from 'react-native';

import Colors from '../../constants/colors';
import { FONT } from '../../theme/fonts';
import { HEIGHT, WIDTH } from '../../utils/responsive';
import AreaIcon from '../../assets/svgs/Area.svg';
import CalenderIcon from '../../assets/svgs/Calender.svg';
import ConstructionIcon from '../../assets/svgs/Construction.svg';
import StairsIcon from '../../assets/svgs/Stairs.svg';
import Phone2Icon from '../../assets/svgs/Phone2.svg';
import Popup from '../../components/Popup';
import Location from '../../assets/svgs/LocationIcon.svg';
import GreyMobile from '../../assets/svgs/greyMobile.svg';
import GreyAdress from '../../assets/svgs/GreyAdress.svg';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import ApiManager, { IMG_URL } from '../../apis/ApiManager';
import ImageViewing from 'react-native-image-viewing';
import { triggerHaptic } from '../../utils/hapticks';
import ScreenWrapper from '../../utils/screenWrapper';
import FloorArea from '../../assets/svgs/FloorArea.svg';
import RNImmediatePhoneCall from 'react-native-immediate-phone-call';
import BackArrow from '../../assets/svgs/LeftArrow.svg';
import { formatFullAddress } from '../../utils/address';

const getImageUrl = (path: string) =>
  `${IMG_URL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;

const GeneralEnquiryScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { projectId, fromProjectsScreen, interestedStatus } =
    route.params || {};
  const token = useSelector(state => state.auth.userToken);
  const user = useSelector(state => state.auth.user);
  const userId = user?._id;

  const [showPopup, setShowPopup] = useState(false);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(false);
  const [viewerVisible, setViewerVisible] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [imgError, setImgError] = useState(false);
  const screenWidth = Dimensions.get('window').width;

  const isQuoteExpired = project?.quoteLastDate
    ? new Date(project.quoteLastDate).getTime() < new Date().getTime()
    : false;

  const showInterestButton =
    !isQuoteExpired && !fromProjectsScreen && !interestedStatus;

  console.log();

  const projectImages: string[] = Array.isArray(project?.image)
    ? project.image
    : [];
  const galleryImages: Array<string | null> =
    projectImages.length > 0 ? projectImages : [null];
  const imageUrls = projectImages.map((img: string) => ({
    uri: getImageUrl(img),
  }));
  const openViewer = (index: number) => {
    if (imageUrls.length === 0) return;

    setCurrentIndex(index);
    setViewerVisible(true);
  };

  const requestCallPermission = async () => {
    if (Platform.OS !== 'android') return true;

    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CALL_PHONE,
      {
        title: 'Phone Call Permission',
        message: 'App needs permission to make phone calls',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      },
    );

    return granted === PermissionsAndroid.RESULTS.GRANTED;
  };

  const handleCall = async () => {
    const phone = project?.userId?.phone;

    if (!phone) {
      Alert.alert('Phone number not available');
      return;
    }

    const phoneNumber = String(phone).replace(/[^\d+]/g, '');
    if (!phoneNumber) {
      Alert.alert('Phone number not available');
      return;
    }

    try {
      if (Platform.OS === 'ios') {
        await Linking.openURL(`tel:${phoneNumber}`);
      } else {
        const hasPermission = await requestCallPermission();
        if (!hasPermission) {
          Alert.alert('Permission Denied');
          return;
        }

        RNImmediatePhoneCall.immediatePhoneCall(phoneNumber);
      }

      triggerHaptic('impactHeavy');
    } catch (error) {
      console.error('Unable to open enquiry call:', error);
      Alert.alert('Unable to make call', 'Please try again later.');
    }
  };

  const fetchProjectDetails = useCallback(async () => {
    if (!projectId || !token) {
      setProject(null);
      return;
    }

    try {
      setLoading(true);

      const response = await ApiManager.getProjectDetails(projectId, token);

      if (response?.data?.status === 'success') {
        setProject(response.data.data.project);
      }
    } catch (error) {
      console.log('Details error', error);
    } finally {
      setLoading(false);
    }
  }, [projectId, token]);

  useEffect(() => {
    fetchProjectDetails();
  }, [fetchProjectDetails]);

  const priceRanges = [
    { max: 0, label: '0 - 5 Lakh' },
    { max: 2.5, label: '5 - 10 Lakh' },
    { max: 5, label: '10 - 15 Lakh' },
    { max: 7.5, label: '15 - 20 Lakh' },
    { max: 10, label: '20 - 25 Lakh' },
    { max: 12.5, label: '25 - 30 Lakh' },
    { max: 15, label: '30 - 35 Lakh' },
    { max: 17.5, label: '35 - 40 Lakh' },
    { max: 20, label: '40 - 45 Lakh' },
    { max: 22.5, label: '45 - 50 Lakh' },
    { max: 25, label: '50 - 55 Lakh' },
    { max: 27.5, label: '55 - 60 Lakh' },
    { max: 30, label: '60 - 65 Lakh' },
    { max: 32.5, label: '65 - 70 Lakh' },
    { max: 35, label: '70 - 75 Lakh' },
    { max: 37.5, label: '75 - 80 Lakh' },
    { max: 40, label: '80 - 85 Lakh' },
    { max: 42.5, label: '85 - 90 Lakh' },
    { max: 45, label: '90 - 95 Lakh' },
    { max: 47.5, label: '95 Lakh - 1 CR' },

    { max: 50, label: '1 - 1.05 CR' },
    { max: 52.5, label: '1.05 - 1.10 CR' },
    { max: 55, label: '1.10 - 1.15 CR' },
    { max: 57.5, label: '1.15 - 1.20 CR' },
    { max: 60, label: '1.20 - 1.25 CR' },
    { max: 62.5, label: '1.25 - 1.30 CR' },
    { max: 65, label: '1.30 - 1.35 CR' },
    { max: 67.5, label: '1.35 - 1.40 CR' },
    { max: 70, label: '1.40 - 1.45 CR' },
    { max: 72.5, label: '1.45 - 1.50 CR' },
    { max: 75, label: '1.50 - 1.55 CR' },
    { max: 77.5, label: '1.55 - 1.60 CR' },
    { max: 80, label: '1.60 - 1.65 CR' },
    { max: 82.5, label: '1.65 - 1.70 CR' },
    { max: 85, label: '1.70 - 1.75 CR' },
    { max: 87.5, label: '1.75 - 1.80 CR' },
    { max: 90, label: '1.80 - 1.85 CR' },
    { max: 92.5, label: '1.85 - 1.90 CR' },
    { max: 95, label: '1.90 - 1.95 CR' },
    { max: 97.5, label: '1.95 - 2 CR' },

    { max: 100, label: '2 CR+' },
  ];

  const getPriceLabel = value => {
    if (value === undefined || value === null) return 'N/A';

    const range = priceRanges.find(r => value <= r.max);

    return range ? range.label : '2 CR+';
  };

  const DetailRow = ({ label, value, icon }: any) => {
    return (
      <View style={styles.detailRow}>
        <View style={styles.detailRowLabel}>
          {icon}
          <Text style={styles.detailLabel}>{label}</Text>
        </View>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }
  return (
    <ScreenWrapper style={styles.container}>
      <ScrollView style={styles.container}>
        <View style={styles.hero}>
          {galleryImages.length === 1 ? (
            <TouchableOpacity onPress={() => openViewer(0)}>
              <Image
                source={
                  galleryImages[0] && !imgError
                    ? { uri: getImageUrl(galleryImages[0]) }
                    : require('../../assets/images/NoImg1.jpeg')
                }
                style={styles.image}
                resizeMode="cover"
                onError={() => setImgError(true)}
              />
            </TouchableOpacity>
          ) : (
            <FlatList
              data={galleryImages}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(_, index) => index.toString()}
              getItemLayout={(_, index) => ({
                length: screenWidth,
                offset: screenWidth * index,
                index,
              })}
              renderItem={({ item, index }) => (
                <TouchableOpacity onPress={() => openViewer(index)}>
                  <Image
                    source={
                      item && !imgError
                        ? { uri: getImageUrl(item) }
                        : require('../../assets/images/NoImg1.jpeg')
                    }
                    style={[styles.image, { width: screenWidth }]}
                    resizeMode="cover"
                    onError={() => setImgError(true)}
                  />
                </TouchableOpacity>
              )}
            />
          )}
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => {
              if (navigation.canGoBack()) navigation.goBack();
            }}
          >
            <BackArrow width={25} height={25} />
          </TouchableOpacity>
        </View>
        {galleryImages.length > 1 && (
          <View style={styles.thumbnailContainer}>
            {/* <View
              pointerEvents="none"
              style={styles.thumbnailBackdrop}
            /> */}
            <View style={styles.thumbnailList}>
              {galleryImages.slice(0, 3).map((image, index) => (
                <TouchableOpacity key={index} onPress={() => openViewer(index)}>
                  <Image
                    source={
                      image
                        ? { uri: getImageUrl(image) }
                        : require('../../assets/images/NoImg1.jpeg')
                    }
                    style={styles.thumbnail}
                  />
                </TouchableOpacity>
              ))}
              {galleryImages.length > 3 && (
                <TouchableOpacity
                  style={styles.moreThumbnail}
                  accessibilityRole="button"
                  accessibilityLabel={`View all ${galleryImages.length} project photos`}
                  onPress={() => openViewer(0)}
                >
                  <ImageBackground
                    source={
                      galleryImages[3]
                        ? { uri: getImageUrl(galleryImages[3]) }
                        : require('../../assets/images/NoImg1.jpeg')
                    }
                    style={StyleSheet.absoluteFill}
                    imageStyle={styles.moreThumbnailImage}
                  />
                  <Text style={styles.moreText}>{galleryImages.length}+</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
        <View style={styles.detailsCard}>
          {/* Title */}
          <Text style={styles.title}>{project?.projectName}</Text>
          <View style={styles.locationRow}>
            <Location width={20} height={17} />
            <Text style={styles.location}>{formatFullAddress(project)}</Text>
          </View>

          <View style={styles.contactRow}>
            <View style={styles.contactInfo}>
              <GreyMobile width={25} height={25} />
              <View style={styles.contactText}>
                <Text style={styles.sectionTitle}>Mobile Number</Text>
                <Text style={styles.mobile}>
                  {project?.userId?.phone || 'Hidden'}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.callBtn} onPress={handleCall}>
              <View style={styles.callButtonContent}>
                <Phone2Icon />
                <Text style={styles.callText}>Call</Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.dashedDivider} />

          <View style={styles.addressRow}>
            <GreyAdress width={25} height={25} />
            <View style={styles.addressText}>
              <Text style={styles.sectionTitle}>Full Plot Address</Text>
              <Text style={styles.addressValue}>
                {formatFullAddress(project) || 'N/A'}
              </Text>
            </View>
          </View>

          <View style={styles.dashedDivider} />

          {/* Services */}
          <Text style={styles.servicesTitle}>Services Customer Need</Text>
          {/* from api services are not comming */}
          <View style={styles.tagRow}>
            {(Array.isArray(project?.services) ? project.services : []).map(
              (item, index) => (
                <View key={index} style={styles.tag}>
                  <Text style={styles.tagText}>{item}</Text>
                </View>
              ),
            )}
          </View>
          {/* Details */}
          <Text style={styles.heading}>Project Detail</Text>
          <DetailRow
            icon={<AreaIcon />}
            label="Plot Size"
            value={
              project?.plotSize !== undefined && project?.plotSize !== null
                ? `${project.plotSize} sq.ft`
                : 'N/A'
            }
          />
          <View style={styles.dashedDivider} />
          <DetailRow
            icon={<FloorArea height={25} width={25} />}
            label="Floor Area"
            value={`${project?.floorArea ?? 'N/A'} sq.ft`}
          />
          <View style={styles.dashedDivider} />
          <DetailRow
            icon={<StairsIcon />}
            label="No Of Floors"
            value={project?.noOfFloors || 'N/A'}
          />
          <View style={styles.dashedDivider} />
          <DetailRow
            icon={<CalenderIcon />}
            label="Quote Last Date"
            value={
              project?.quoteLastDate
                ? new Date(project.quoteLastDate).toDateString()
                : 'N/A'
            }
          />
          <View style={styles.dashedDivider} />
          <DetailRow
            icon={<ConstructionIcon />}
            label="Type Of Quote"
            value={project?.typeOfQuote || 'N/A'}
          />
          <View style={styles.dashedDivider} />
          {/* Budget / Price Range */}
          <DetailRow
            icon={<ConstructionIcon />}
            label="Price Range"
            value={getPriceLabel(project?.priceRange)}
          />
          <View style={styles.dashedDivider} />
          {/* Interested Button */}
          {showInterestButton && (
            <TouchableOpacity
              style={styles.interestedBtn}
              onPress={() => setShowPopup(true)}
            >
              <Text style={styles.interestedText}>I'm Interested</Text>
            </TouchableOpacity>
          )}
        </View>
        <Popup
          title={'Show Your Interest'}
          visible={showPopup}
          onClose={() => setShowPopup(false)}
          showQuotation={false}
          projectId={projectId}
          token={token}
          userId={userId}
        />
        <ImageViewing
          images={imageUrls}
          imageIndex={currentIndex}
          visible={viewerVisible}
          onRequestClose={() => setViewerVisible(false)}
        />
      </ScrollView>
    </ScreenWrapper>
  );
};

export default GeneralEnquiryScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    paddingBottom: 20,
  },

  hero: {
    position: 'relative',
  },

  image: {
    width: Dimensions.get('window').width,
    height: HEIGHT(35),
  },

  backBtn: {
    position: 'absolute',
    top: 40,
    left: 20,
    backgroundColor: 'rgba(222, 221, 221, 0.88)',
    padding: 8,
    width: 44,
    height: 44,
    borderRadius: 22,
    zIndex: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  thumbnailContainer: {
    flexDirection: 'row',
    marginTop: -25,
    marginBottom: 0,
    paddingHorizontal: WIDTH(4),
    justifyContent: 'center',
    zIndex: 2,
    elevation: 6,
  },

  thumbnailBackdrop: {
    position: 'absolute',
    top: -53,
    alignSelf: 'center',
    width: '92%',
    height: 78,
    borderRadius: 22,
    backgroundColor: 'rgba(225, 238, 181, 0.62)',
  },

  thumbnailList: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    width: '92%',
    backgroundColor: 'rgba(240, 240, 240, 0.9)',
    justifyContent: 'center',
    borderRadius: 20,
    // shadowColor: '#000',
    // shadowOffset: { width: 0, height: 2 },
    // shadowOpacity: 0.12,
    // shadowRadius: 5,
    // elevation: 5,
  },

  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 9,
    marginHorizontal: 6,
  },

  moreThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 9,
    marginHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#00000070',
    overflow: 'hidden',
  },

  moreThumbnailImage: {
    borderRadius: 9,
    opacity: 0.65,
  },

  moreText: {
    color: '#fff',
    fontSize: 20,
    fontFamily: FONT.POPPINS_SEMIBOLD,
  },

  detailsCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },

  title: {
    fontSize: 18,
    fontFamily: FONT.POPPINS_SEMIBOLD,
    marginBottom: 4,
  },

  location: {
    flex: 1,
    flexShrink: 1,
    fontFamily: FONT.POPPINS_REGULAR,
    fontSize: 14,
    color: '#757575',
  },

  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },

  sectionTitle: {
    fontSize: 14,
    color: 'black',
    fontFamily: FONT.POPPINS_REGULAR,
  },

  servicesTitle: {
    fontSize: 14,
    color: 'black',
    fontFamily: FONT.POPPINS_REGULAR,
    marginTop: 18,
  },

  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },

  tag: {
    backgroundColor: '#9FEDA8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    marginBottom: 8,
    minHeight: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagText: {
    color: 'black',
    fontSize: 12,
    fontFamily: FONT.POPPINS_REGULAR,
  },

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 18,
    marginHorizontal: 4,
  },

  detailRowLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 1,
  },

  detailLabel: {
    color: 'grey',
    fontSize: 16,
    fontFamily: FONT.POPPINS_REGULAR,
    flexShrink: 1,
  },

  detailValue: {
    fontFamily: FONT.POPPINS_MEDIUM,
    fontSize: 16,
    textAlign: 'right',
    flexShrink: 1,
    marginLeft: 8,
  },

  heading: {
    fontSize: 16,
    fontFamily: FONT.POPPINS_SEMIBOLD,
    marginTop: 20,
    marginBottom: 5,
  },

  contactRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
  },

  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },

  contactText: {
    marginLeft: 10,
  },

  callButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 14,
  },

  addressText: {
    marginLeft: 10,
    flex: 1,
  },

  addressValue: {
    color: 'grey',
    fontSize: 16,
    fontFamily: FONT.POPPINS_MEDIUM,
    flexShrink: 1,
    marginTop: 4,
  },

  mobile: {
    fontSize: 16,
    fontFamily: FONT.POPPINS_REGULAR,
    fontWeight: '400',
    color: '#757575',
  },

  callBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 10,
  },

  callText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: FONT.POPPINS_SEMIBOLD,
    fontWeight: '600',
  },

  interestedBtn: {
    backgroundColor: Colors.primary,
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },

  interestedText: {
    color: '#fff',
    fontFamily: FONT.POPPINS_MEDIUM,
  },
  dashedDivider: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#ccc',
  },
});
